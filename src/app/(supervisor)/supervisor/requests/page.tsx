import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { getSupervisorRequests } from "@/features/internal-requests/queries";
import { SupervisorRequestManager } from "@/features/internal-requests/supervisor-request-manager";
import { getSupervisorCandidateData } from "@/features/supervisor/candidates/queries";
import { requireRole } from "@/lib/permissions";
import { createClient } from "@/supabase/server";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";

export const metadata = {
  title: "Solicitudes internas",
  robots: { index: false, follow: false },
};

export default async function SupervisorRequestsPage() {
  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) return <ConfigurationRequired />;

  const supabase = await createClient();
  const [requests, candidateData, citiesResult, fleetsResult] =
    await Promise.all([
    getSupervisorRequests(),
    getSupervisorCandidateData(access.userId),
    supabase.from("cities").select("id, name").eq("status", "active").order("name"),
    supabase
      .from("fleets")
      .select("id, name, city_id")
      .eq("status", "active")
      .order("name"),
  ]);

  if (citiesResult.error || fleetsResult.error) {
    throw new Error("No fue posible cargar las opciones de destino.");
  }
  const cityIdsByFleet = await getFleetCityIds(
    supabase,
    fleetsResult.data ?? [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portal del supervisor"
        title="Solicitudes internas"
        description="Solicita cambios y revisiones para candidatos de tus flotas."
      />
      <SupervisorRequestManager
        requests={requests}
        candidates={candidateData.candidates}
        cities={citiesResult.data ?? []}
        fleets={(fleetsResult.data ?? []).map((fleet) => ({
          ...fleet,
          city_ids: cityIdsByFleet.get(fleet.id) ?? [],
        }))}
      />
    </div>
  );
}
