import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

type FleetWithPrimaryCity = {
  id: string;
  city_id: string;
};

export async function getFleetCityIds(
  client: SupabaseClient<Database>,
  fleets: FleetWithPrimaryCity[],
) {
  const cityIdsByFleet = new Map<string, string[]>(
    fleets.map((fleet) => [fleet.id, [fleet.city_id]]),
  );
  if (fleets.length === 0) return cityIdsByFleet;

  const { data, error } = await client
    .from("fleet_cities")
    .select("fleet_id, city_id")
    .in(
      "fleet_id",
      fleets.map((fleet) => fleet.id),
    );

  // Compatibility while the fleet_cities migration is pending.
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return cityIdsByFleet;
  }
  if (error) throw error;

  cityIdsByFleet.clear();
  for (const relation of data ?? []) {
    const current = cityIdsByFleet.get(relation.fleet_id) ?? [];
    current.push(relation.city_id);
    cityIdsByFleet.set(relation.fleet_id, current);
  }

  for (const fleet of fleets) {
    if (!cityIdsByFleet.has(fleet.id)) {
      cityIdsByFleet.set(fleet.id, [fleet.city_id]);
    }
  }

  return cityIdsByFleet;
}
