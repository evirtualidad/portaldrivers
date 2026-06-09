import { NextResponse } from "next/server";

import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import type {
  PortalNotificationItem,
  PortalNotificationsResponse,
} from "@/types/portal-notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || profile.status !== "active") {
    return NextResponse.json({ message: "Acceso denegado." }, { status: 403 });
  }

  const items =
    profile.role === "ADMIN"
      ? await getAdminNotifications()
      : profile.role === "FLEET_SUPERVISOR"
        ? await getSupervisorNotifications(user.id)
        : [];

  const response: PortalNotificationsResponse = {
    items,
    total: items.reduce((total, item) => total + item.count, 0),
  };

  return NextResponse.json(response, {
    headers: { "Cache-Control": "no-store" },
  });
}

async function getAdminNotifications(): Promise<PortalNotificationItem[]> {
  const admin = createAdminClient();
  const [documentsResult, reviewResult, observedResult, requestsResult] =
    await Promise.all([
      admin
        .from("candidate_documents")
        .select("candidate_id")
        .eq("status", "pending"),
      admin
        .from("candidates")
        .select("id", { count: "exact", head: true })
        .in("current_status", ["documentos_enviados", "en_revision"]),
      admin
        .from("candidates")
        .select("id", { count: "exact", head: true })
        .eq("current_status", "observado"),
      admin
        .from("internal_requests")
        .select("id", { count: "exact", head: true })
        .in("current_status", ["pending", "in_review"]),
    ]);

  if (
    documentsResult.error ||
    reviewResult.error ||
    observedResult.error ||
    requestsResult.error
  ) {
    throw new Error("No fue posible cargar las notificaciones administrativas.");
  }

  const candidatesWithPendingDocuments = new Set(
    (documentsResult.data ?? []).map((document) => document.candidate_id),
  ).size;

  return compactNotifications([
    {
      id: "admin-document-review",
      title: "Expedientes por revisar",
      description: "Candidatos con documentos pendientes de decisión.",
      href: "/admin/candidates",
      count: candidatesWithPendingDocuments,
      tone: "warning",
    },
    {
      id: "admin-process-review",
      title: "Procesos en revisión",
      description: "Candidatos esperando seguimiento del equipo.",
      href: "/admin/candidates",
      count: reviewResult.count ?? 0,
      tone: "info",
    },
    {
      id: "admin-observed",
      title: "Candidatos con observaciones",
      description: "Expedientes que requieren una corrección.",
      href: "/admin/candidates",
      count: observedResult.count ?? 0,
      tone: "danger",
    },
    {
      id: "admin-requests",
      title: "Solicitudes por atender",
      description: "Solicitudes internas pendientes o en revisión.",
      href: "/admin/requests",
      count: requestsResult.count ?? 0,
      tone: "warning",
    },
  ]);
}

async function getSupervisorNotifications(
  userId: string,
): Promise<PortalNotificationItem[]> {
  const supabase = await createClient();
  const { data: fleets, error: fleetsError } = await supabase
    .from("fleets")
    .select("id")
    .eq("supervisor_id", userId);

  if (fleetsError) {
    throw new Error("No fue posible cargar las flotas del supervisor.");
  }

  const fleetIds = (fleets ?? []).map((fleet) => fleet.id);
  const candidatesResult = fleetIds.length
    ? await supabase
        .from("candidates")
        .select("id, current_status")
        .in("fleet_id", fleetIds)
    : { data: [], error: null };
  const requestsResult = await supabase
    .from("internal_requests")
    .select("id", { count: "exact", head: true })
    .eq("requested_by", userId)
    .in("current_status", ["pending", "in_review"]);

  if (candidatesResult.error || requestsResult.error) {
    throw new Error("No fue posible cargar las notificaciones del supervisor.");
  }

  const candidates = candidatesResult.data ?? [];
  const inReview = candidates.filter((candidate) =>
    ["documentos_enviados", "en_revision"].includes(candidate.current_status),
  ).length;
  const observed = candidates.filter(
    (candidate) => candidate.current_status === "observado",
  ).length;

  return compactNotifications([
    {
      id: "supervisor-process-review",
      title: "Procesos en revisión",
      description: "Candidatos de tus flotas esperando seguimiento.",
      href: "/supervisor/candidates",
      count: inReview,
      tone: "info",
    },
    {
      id: "supervisor-observed",
      title: "Candidatos con observaciones",
      description: "Expedientes de tus flotas que requieren atención.",
      href: "/supervisor/candidates",
      count: observed,
      tone: "danger",
    },
    {
      id: "supervisor-requests",
      title: "Solicitudes en proceso",
      description: "Solicitudes que aún esperan una decisión administrativa.",
      href: "/supervisor/requests",
      count: requestsResult.count ?? 0,
      tone: "warning",
    },
  ]);
}

function compactNotifications(items: PortalNotificationItem[]) {
  return items.filter((item) => item.count > 0);
}
