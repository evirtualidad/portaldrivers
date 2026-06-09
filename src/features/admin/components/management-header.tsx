import { PageHeader } from "@/components/layout/page-header";

type ManagementHeaderProps = {
  title: string;
  description: string;
  action: React.ReactNode;
};

export function ManagementHeader({
  title,
  description,
  action,
}: ManagementHeaderProps) {
  return (
    <PageHeader
      eyebrow="Administración"
      title={title}
      description={description}
      actions={action}
    />
  );
}
