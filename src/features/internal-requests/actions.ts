"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/features/admin/action-state";
import { validationError } from "@/features/admin/server-utils";
import {
  createInternalRequestSchema,
  resolveInternalRequestSchema,
} from "@/features/internal-requests/validation";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";
import { requireAdmin, requireRole } from "@/lib/permissions";
import { createClient } from "@/supabase/server";

const supervisorRequestsPath = "/supervisor/requests";
const adminRequestsPath = "/admin/requests";

function requestDatabaseError(message: string): AdminActionState {
  const normalized = message.toLowerCase();

  if (normalized.includes("open request") || normalized.includes("unique")) {
    return {
      status: "error",
      message: "Ya existe una solicitud abierta de este tipo para el candidato.",
    };
  }
  if (normalized.includes("30") || normalized.includes("eligible")) {
    return {
      status: "error",
      message: "El candidato todavía no cumple la regla de 30 días.",
    };
  }
  if (normalized.includes("blocked")) {
    return {
      status: "error",
      message: "El candidato no está bloqueado actualmente.",
    };
  }
  if (normalized.includes("target fleet") && normalized.includes("active")) {
    return {
      status: "error",
      message: "La flota destino ya no está activa.",
    };
  }
  if (
    normalized.includes("requested city") ||
    normalized.includes("fleet city") ||
    normalized.includes("candidate city")
  ) {
    return {
      status: "error",
      message: "La flota destino no está asociada a la ciudad solicitada.",
    };
  }
  if (normalized.includes("previous_fleet_differs")) {
    return {
      status: "error",
      message:
        "El cambio de ciudad conserva la misma flota y requiere actualizar la función de base de datos.",
    };
  }
  if (normalized.includes("outside") || normalized.includes("scope")) {
    return {
      status: "error",
      message: "No tienes acceso a ese candidato.",
    };
  }

  return { status: "error", message: "No fue posible completar la solicitud." };
}

export async function createInternalRequestAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = createInternalRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) {
    return { status: "error", message: "Supabase no está configurado." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_internal_request", {
    target_candidate_id: parsed.data.candidate_id,
    target_request_type: parsed.data.request_type,
    request_description: parsed.data.description,
    requested_city_id:
      parsed.data.request_type === "city_change"
        ? parsed.data.target_city_id
        : null,
    requested_fleet_id: ["city_change", "fleet_change"].includes(
      parsed.data.request_type,
    )
      ? parsed.data.target_fleet_id
      : null,
  });

  if (error) return requestDatabaseError(error.message);

  revalidatePath(supervisorRequestsPath);
  revalidatePath("/supervisor/dashboard");
  return { status: "success", message: "Solicitud creada correctamente." };
}

export async function resolveInternalRequestAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = resolveInternalRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  const access = await requireAdmin();
  if (!access.configured) {
    return { status: "error", message: "Supabase no está configurado." };
  }
  if (
    parsed.data.status !== "in_review" &&
    (!parsed.data.response || parsed.data.response.length < 3)
  ) {
    return {
      status: "error",
      message: "Escribe una respuesta administrativa.",
      fieldErrors: { response: ["La respuesta debe tener al menos 3 caracteres."] },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_internal_request", {
    target_request_id: parsed.data.id,
    resolution_status: parsed.data.status,
    resolution_response: parsed.data.response,
  });

  if (error) return requestDatabaseError(error.message);

  await processCandidateEmailQueueSafely();
  revalidatePath(adminRequestsPath);
  revalidatePath("/admin/dashboard");
  revalidatePath("/supervisor/requests");
  revalidatePath("/supervisor/candidates");
  revalidatePath("/candidate/dashboard");
  return {
    status: "success",
    message:
      parsed.data.status === "in_review"
        ? "Solicitud marcada en revisión."
        : "Solicitud resuelta correctamente.",
  };
}
