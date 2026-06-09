import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import {
  SupervisorManager,
  type SupervisorListItem,
} from "@/features/admin/supervisors/supervisor-manager";
import { requireAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export const metadata = {
  title: "Supervisores",
  robots: { index: false, follow: false },
};

export default async function SupervisorsPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const [supervisorsResult, fleetsResult] = await Promise.all([
    admin
      .from("users")
      .select("id, full_name, email, phone, status")
      .eq("role", "FLEET_SUPERVISOR")
      .order("full_name"),
    admin.from("fleets").select("supervisor_id"),
  ]);

  if (supervisorsResult.error || fleetsResult.error) {
    throw new Error("No fue posible cargar los supervisores.");
  }

  const counts = new Map<string, number>();
  for (const fleet of fleetsResult.data ?? []) {
    if (fleet.supervisor_id) {
      counts.set(
        fleet.supervisor_id,
        (counts.get(fleet.supervisor_id) ?? 0) + 1,
      );
    }
  }

  const items: SupervisorListItem[] = (supervisorsResult.data ?? []).map(
    (supervisor) => ({
      ...supervisor,
      fleetCount: counts.get(supervisor.id) ?? 0,
    }),
  );

  return <SupervisorManager supervisors={items} />;
}
