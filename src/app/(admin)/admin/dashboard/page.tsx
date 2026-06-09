import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { OperationalDashboard } from "@/features/dashboard/operational-dashboard";
import { getAdminDashboardData } from "@/features/dashboard/queries";
import { requireAdmin } from "@/lib/permissions";

export const metadata = {
  title: "Dashboard ejecutivo",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const data = await getAdminDashboardData();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administración general"
        title="Rendimiento de reclutamiento"
        description="Visibilidad ejecutiva del pipeline, tiempos de respuesta y carga operativa por ciudad y flota."
      />
      <OperationalDashboard
        {...data}
        candidateBasePath="/admin/candidates"
        scopeLabel="registros en el período"
      />
    </div>
  );
}
