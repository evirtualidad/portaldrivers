import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { AdminRequestManager } from "@/features/internal-requests/admin-request-manager";
import { getAdminRequests } from "@/features/internal-requests/queries";
import { requireAdmin } from "@/lib/permissions";

export const metadata = {
  title: "Solicitudes internas",
  robots: { index: false, follow: false },
};

export default async function AdminRequestsPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const requests = await getAdminRequests();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administración general"
        title="Solicitudes internas"
        description="Revisa y resuelve solicitudes enviadas por supervisores de flota."
      />
      <AdminRequestManager requests={requests} />
    </div>
  );
}
