import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { SupervisorCandidateList } from "@/features/supervisor/candidates/candidate-list";
import { getSupervisorCandidateData } from "@/features/supervisor/candidates/queries";
import { requireRole } from "@/lib/permissions";

export const metadata = {
  title: "Candidatos de la flota",
  robots: { index: false, follow: false },
};

export default async function SupervisorCandidatesPage() {
  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) return <ConfigurationRequired />;

  const { candidates, cities } = await getSupervisorCandidateData(access.userId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Portal del supervisor"
        title="Candidatos"
        description="Consulta exclusivamente los candidatos asignados a tus flotas."
      />
      <SupervisorCandidateList candidates={candidates} cities={cities} />
    </div>
  );
}
