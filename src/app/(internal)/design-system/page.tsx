import { DesignSystemPreview } from "@/components/design-system/design-system-preview";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { requireAdmin } from "@/lib/permissions";

export const metadata = {
  title: "Design System",
  description: "Catálogo interno de componentes del Driver Recruitment CRM.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DesignSystemPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  return <DesignSystemPreview />;
}
