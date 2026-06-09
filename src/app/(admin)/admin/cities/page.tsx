import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { CityManager, type CityListItem } from "@/features/admin/cities/city-manager";
import { requireAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";

export const metadata = {
  title: "Ciudades",
  robots: { index: false, follow: false },
};

export default async function CitiesPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const [{ data: cities, error }, { data: fleets, error: fleetsError }] =
    await Promise.all([
    admin.from("cities").select("id, name, status, created_at").order("name"),
    admin.from("fleets").select("id, city_id"),
  ]);

  if (error || fleetsError) throw new Error("No fue posible cargar las ciudades.");

  const counts = new Map<string, number>();
  const cityIdsByFleet = await getFleetCityIds(admin, fleets ?? []);
  for (const cityIds of cityIdsByFleet.values()) {
    for (const cityId of cityIds) {
      counts.set(cityId, (counts.get(cityId) ?? 0) + 1);
    }
  }

  const items: CityListItem[] = (cities ?? []).map((city) => ({
    ...city,
    fleetCount: counts.get(city.id) ?? 0,
  }));

  return <CityManager cities={items} />;
}
