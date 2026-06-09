import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { OperationalDashboard } from "@/features/dashboard/operational-dashboard";
import { getSupervisorDashboardHistory } from "@/features/dashboard/queries";
import { getSupervisorCandidateData } from "@/features/supervisor/candidates/queries";
import { requireRole } from "@/lib/permissions";

export const metadata = {
  title: "Panel del supervisor",
  robots: { index: false, follow: false },
};

export default async function SupervisorDashboardPage() {
  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) return <ConfigurationRequired />;

  const { candidates } = await getSupervisorCandidateData(access.userId);
  const dashboardData = await getSupervisorDashboardHistory(
    candidates.map((candidate) => candidate.id),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portal del supervisor"
        title="Rendimiento de tus flotas"
        description="Seguimiento del pipeline y tiempos de atención limitado exclusivamente a tus candidatos asignados."
      />
      <OperationalDashboard
        candidates={candidates}
        {...dashboardData}
        candidateBasePath="/supervisor/candidates"
        scopeLabel="candidatos de tus flotas"
      />
    </div>
  );
}
