import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn("border-dashed bg-card/60", className)}>
      <CardContent
        className={cn(
          "flex flex-col items-center px-6 text-center",
          compact ? "py-8" : "py-12",
        )}
      >
        <span className="mb-4 flex size-11 items-center justify-center rounded-full bg-secondary">
          <Icon className="size-5 text-muted-foreground" />
        </span>
        <h2 className="font-medium">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
        {action && <div className="mt-5">{action}</div>}
      </CardContent>
    </Card>
  );
}
