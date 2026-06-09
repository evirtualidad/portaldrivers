import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

type CandidateInfoCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

export function CandidateInfoCard({
  icon: Icon,
  label,
  value,
}: CandidateInfoCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
          <Icon className="size-4 text-primary" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="mt-1 break-words text-sm font-medium">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
