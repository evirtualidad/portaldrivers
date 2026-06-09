import { RolePortalLayout } from "@/components/layout/role-portal-layout";
import { adminNavigation } from "@/config/navigation";

export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RolePortalLayout
      rootPath="/admin"
      navigation={adminNavigation}
      portalLabel="Administración general"
    >
      {children}
    </RolePortalLayout>
  );
}
