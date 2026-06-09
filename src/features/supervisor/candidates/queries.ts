import "server-only";

import { createClient } from "@/supabase/server";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";
import type { Enums } from "@/types/database";

export type SupervisorCandidate = {
  id: string;
  full_name: string;
  dni: string;
  phone: string;
  email: string | null;
  license_number: string;
  vehicle_plate: string;
  current_status: Enums<"candidate_status">;
  city_id: string;
  city_name: string;
  fleet_id: string;
  fleet_name: string;
  created_at: string;
  previous_fleet_id: string | null;
  previous_fleet_exit_date: string | null;
  can_change_fleet: boolean;
};

export type SupervisorFleet = {
  id: string;
  name: string;
  city_ids: string[];
};

export async function getSupervisorCandidateData(userId: string) {
  const supabase = await createClient();
  const { data: fleets, error: fleetsError } = await supabase
    .from("fleets")
    .select("id, name, city_id")
    .eq("supervisor_id", userId)
    .order("name");

  if (fleetsError) {
    throw new Error("No fue posible cargar las flotas asignadas.");
  }

  const fleetIds = (fleets ?? []).map((fleet) => fleet.id);
  if (fleetIds.length === 0) {
    return { candidates: [], fleets: [], cities: [] };
  }
  const cityIdsByFleet = await getFleetCityIds(supabase, fleets ?? []);
  const supervisorFleets: SupervisorFleet[] = (fleets ?? []).map((fleet) => ({
    ...fleet,
    city_ids: cityIdsByFleet.get(fleet.id) ?? [],
  }));

  const { data: candidates, error: candidatesError } = await supabase
    .from("candidates")
    .select(
      "id, full_name, dni, phone, email, license_number, vehicle_plate, current_status, city_id, fleet_id, created_at, previous_fleet_id, previous_fleet_exit_date, can_change_fleet",
    )
    .in("fleet_id", fleetIds)
    .order("created_at", { ascending: false });

  if (candidatesError) {
    throw new Error("No fue posible cargar los candidatos de la flota.");
  }

  const cityIds = [...new Set((candidates ?? []).map((candidate) => candidate.city_id))];
  const { data: cities, error: citiesError } = cityIds.length
    ? await supabase.from("cities").select("id, name").in("id", cityIds).order("name")
    : { data: [], error: null };

  if (citiesError) {
    throw new Error("No fue posible cargar las ciudades.");
  }

  const fleetNames = new Map(supervisorFleets.map((fleet) => [fleet.id, fleet.name]));
  const cityNames = new Map((cities ?? []).map((city) => [city.id, city.name]));
  const items: SupervisorCandidate[] = (candidates ?? []).map((candidate) => ({
    ...candidate,
    can_change_fleet:
      candidate.previous_fleet_id !== null &&
      candidate.previous_fleet_exit_date !== null &&
      candidate.previous_fleet_exit_date <=
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
    fleet_name: fleetNames.get(candidate.fleet_id) ?? "Flota no disponible",
    city_name: cityNames.get(candidate.city_id) ?? "Ciudad no disponible",
  }));

  return {
    candidates: items,
    fleets: supervisorFleets,
    cities: cities ?? [],
  };
}
