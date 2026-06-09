import { RolePortalLayout } from "@/components/layout/role-portal-layout";
import { supervisorNavigation } from "@/config/navigation";

export const dynamic = "force-dynamic";

export default function SupervisorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RolePortalLayout
      rootPath="/supervisor"
      navigation={supervisorNavigation}
      portalLabel="Portal del supervisor"
    >
      {children}
    </RolePortalLayout>
  );
}
