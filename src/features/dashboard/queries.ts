import "server-only";

import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import { candidateDocumentTypes } from "@/features/candidate/constants";
import type { DashboardCandidate } from "@/features/dashboard/analytics";

export async function getAdminDashboardData() {
  const admin = createAdminClient();
  const [candidatesResult, citiesResult, fleetsResult, historyResult, documentsResult, requestsResult] =
    await Promise.all([
      admin
        .from("candidates")
        .select("id, full_name, city_id, fleet_id, current_status, created_at"),
      admin.from("cities").select("id, name"),
      admin.from("fleets").select("id, name"),
      admin
        .from("candidate_status_history")
        .select("candidate_id, new_status, created_at"),
      admin
        .from("candidate_documents")
        .select("candidate_id, status, document_type")
        .in(
          "document_type",
          candidateDocumentTypes.map((document) => document.value),
        ),
      admin
        .from("internal_requests")
        .select("id")
        .in("current_status", ["pending", "in_review"]),
    ]);

  if (
    candidatesResult.error ||
    citiesResult.error ||
    fleetsResult.error ||
    historyResult.error ||
    documentsResult.error ||
    requestsResult.error
  ) {
    throw new Error("No fue posible cargar las métricas administrativas.");
  }

  const cityNames = new Map(
    (citiesResult.data ?? []).map((city) => [city.id, city.name]),
  );
  const fleetNames = new Map(
    (fleetsResult.data ?? []).map((fleet) => [fleet.id, fleet.name]),
  );
  const candidates: DashboardCandidate[] = (candidatesResult.data ?? []).map(
    (candidate) => ({
      id: candidate.id,
      full_name: candidate.full_name,
      city_name: cityNames.get(candidate.city_id) ?? "Ciudad no disponible",
      fleet_name: fleetNames.get(candidate.fleet_id) ?? "Flota no disponible",
      current_status: candidate.current_status,
      created_at: candidate.created_at,
    }),
  );

  return {
    candidates,
    history: historyResult.data ?? [],
    documents: documentsResult.data ?? [],
    openRequests: requestsResult.data?.length ?? 0,
  };
}

export async function getSupervisorDashboardHistory(candidateIds: string[]) {
  if (candidateIds.length === 0) {
    return { history: [], documents: [], openRequests: 0 };
  }
  const supabase = await createClient();
  const [historyResult, documentsResult, requestsResult] = await Promise.all([
    supabase
      .from("candidate_status_history")
      .select("candidate_id, new_status, created_at")
      .in("candidate_id", candidateIds),
    supabase
      .from("candidate_documents")
      .select("candidate_id, status, document_type")
      .in("candidate_id", candidateIds)
      .in(
        "document_type",
        candidateDocumentTypes.map((document) => document.value),
      ),
    supabase
      .from("internal_requests")
      .select("id")
      .in("candidate_id", candidateIds)
      .in("current_status", ["pending", "in_review"]),
  ]);
  if (historyResult.error || documentsResult.error || requestsResult.error) {
    throw new Error("No fue posible cargar las métricas de las flotas.");
  }
  return {
    history: historyResult.data ?? [],
    documents: documentsResult.data ?? [],
    openRequests: requestsResult.data?.length ?? 0,
  };
}
