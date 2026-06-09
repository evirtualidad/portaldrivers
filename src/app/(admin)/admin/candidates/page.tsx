import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { AdminCandidateManager } from "@/features/admin/candidates/candidate-manager";
import { getAdminCandidates } from "@/features/admin/candidates/queries";
import { requireAdmin } from "@/lib/permissions";

export const metadata = {
  title: "Gestión de candidatos",
  robots: { index: false, follow: false },
};

export default async function AdminCandidatesPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const data = await getAdminCandidates();
  const pendingReview = data.candidates.filter((candidate) =>
    ["documentos_enviados", "en_revision", "observado"].includes(
      candidate.current_status,
    ),
  ).length;
  const approved = data.candidates.filter(
    (candidate) => candidate.current_status === "aprobado",
  ).length;
  const activated = data.candidates.filter(
    (candidate) => candidate.current_status === "activado",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gestión de RR. HH."
        title="Candidatos"
        description="Revisa expedientes, documentos y decisiones del proceso de contratación."
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Candidatos"
          value={String(data.candidates.length)}
          helper="expedientes"
          icon={Users}
        />
        <StatCard
          label="Por revisar"
          value={String(pendingReview)}
          helper="requieren atención"
          icon={Clock3}
        />
        <StatCard
          label="Aprobados"
          value={String(approved)}
          helper="pendientes de activar"
          icon={CircleCheckBig}
        />
        <StatCard
          label="Activados"
          value={String(activated)}
          helper="incorporados"
          icon={UserCheck}
        />
      </section>
      <AdminCandidateManager {...data} />
    </div>
  );
}
import { CircleCheckBig, Clock3, UserCheck, Users } from "lucide-react";

import { StatCard } from "@/components/data-display/stat-card";
