import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import {
  FleetManager,
  type FleetListItem,
} from "@/features/admin/fleets/fleet-manager";
import { requireAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";

export const metadata = {
  title: "Flotas",
  robots: { index: false, follow: false },
};

export default async function FleetsPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const [fleetsResult, citiesResult, supervisorsResult] =
    await Promise.all([
    admin
      .from("fleets")
      .select("id, name, city_id, supervisor_id, status")
      .order("name"),
    admin.from("cities").select("id, name, status").order("name"),
    admin
      .from("users")
      .select("id, full_name, status")
      .eq("role", "FLEET_SUPERVISOR")
      .order("full_name"),
  ]);

  if (
    fleetsResult.error ||
    citiesResult.error ||
    supervisorsResult.error
  ) {
    throw new Error("No fue posible cargar las flotas.");
  }

  const cityNames = new Map(
    (citiesResult.data ?? []).map((city) => [city.id, city.name]),
  );
  const supervisorNames = new Map(
    (supervisorsResult.data ?? []).map((supervisor) => [
      supervisor.id,
      supervisor.full_name,
    ]),
  );
  const fleetCityIds = await getFleetCityIds(admin, fleetsResult.data ?? []);

  const items: FleetListItem[] = (fleetsResult.data ?? []).map((fleet) => ({
    id: fleet.id,
    name: fleet.name,
    status: fleet.status,
    supervisor_id: fleet.supervisor_id,
    cityIds: fleetCityIds.get(fleet.id) ?? [fleet.city_id],
    cityNames: (fleetCityIds.get(fleet.id) ?? [fleet.city_id]).map(
      (cityId) => cityNames.get(cityId) ?? "Ciudad inactiva",
    ),
    supervisorName: fleet.supervisor_id
      ? supervisorNames.get(fleet.supervisor_id) ?? "Supervisor inactivo"
      : null,
  }));

  return (
    <FleetManager
      fleets={items}
      cities={citiesResult.data ?? []}
      supervisors={supervisorsResult.data ?? []}
    />
  );
}
