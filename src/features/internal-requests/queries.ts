import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import type { Database, Enums } from "@/types/database";

export type InternalRequestListItem = {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_status: Enums<"candidate_status">;
  requested_by: string;
  requester_name: string;
  request_type: Enums<"internal_request_type">;
  current_status: Enums<"internal_request_status">;
  description: string;
  target_city_id: string | null;
  target_city_name: string | null;
  target_fleet_id: string | null;
  target_fleet_name: string | null;
  admin_response: string | null;
  created_at: string;
  resolved_at: string | null;
};

type RequestRow = {
  id: string;
  candidate_id: string;
  requested_by: string;
  request_type: Enums<"internal_request_type">;
  current_status: Enums<"internal_request_status">;
  description: string;
  target_city_id: string | null;
  target_fleet_id: string | null;
  admin_response: string | null;
  created_at: string;
  resolved_at: string | null;
};

async function hydrateRequests(
  requests: RequestRow[],
  client: SupabaseClient<Database>,
) {
  if (requests.length === 0) return [];

  const candidateIds = [...new Set(requests.map((request) => request.candidate_id))];
  const requesterIds = [...new Set(requests.map((request) => request.requested_by))];
  const cityIds = [
    ...new Set(
      requests
        .map((request) => request.target_city_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const fleetIds = [
    ...new Set(
      requests
        .map((request) => request.target_fleet_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const [candidatesResult, requestersResult, citiesResult, fleetsResult] =
    await Promise.all([
      client
        .from("candidates")
        .select("id, full_name, current_status")
        .in("id", candidateIds),
      client.from("users").select("id, full_name").in("id", requesterIds),
      cityIds.length
        ? client.from("cities").select("id, name").in("id", cityIds)
        : Promise.resolve({ data: [], error: null }),
      fleetIds.length
        ? client.from("fleets").select("id, name").in("id", fleetIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

  if (
    candidatesResult.error ||
    requestersResult.error ||
    citiesResult.error ||
    fleetsResult.error
  ) {
    throw new Error("No fue posible cargar el detalle de las solicitudes.");
  }

  const candidates = new Map(
    (candidatesResult.data ?? []).map((candidate) => [candidate.id, candidate]),
  );
  const requesters = new Map(
    (requestersResult.data ?? []).map((requester) => [
      requester.id,
      requester.full_name,
    ]),
  );
  const cities = new Map(
    (citiesResult.data ?? []).map((city) => [city.id, city.name]),
  );
  const fleets = new Map(
    (fleetsResult.data ?? []).map((fleet) => [fleet.id, fleet.name]),
  );

  return requests.map((request): InternalRequestListItem => {
    const candidate = candidates.get(request.candidate_id);
    return {
      ...request,
      candidate_name: candidate?.full_name ?? "Candidato no disponible",
      candidate_status: candidate?.current_status ?? "nuevo",
      requester_name:
        requesters.get(request.requested_by) ?? "Supervisor no disponible",
      target_city_name: request.target_city_id
        ? cities.get(request.target_city_id) ?? "Ciudad no disponible"
        : null,
      target_fleet_name: request.target_fleet_id
        ? fleets.get(request.target_fleet_id) ?? "Flota no disponible"
        : null,
    };
  });
}

export async function getSupervisorRequests() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("internal_requests")
    .select(
      "id, candidate_id, requested_by, request_type, current_status, description, target_city_id, target_fleet_id, admin_response, created_at, resolved_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error("No fue posible cargar las solicitudes.");

  return hydrateRequests(data ?? [], supabase);
}

export async function getAdminRequests() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("internal_requests")
    .select(
      "id, candidate_id, requested_by, request_type, current_status, description, target_city_id, target_fleet_id, admin_response, created_at, resolved_at",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error("No fue posible cargar las solicitudes.");

  return hydrateRequests(data ?? [], admin);
}
