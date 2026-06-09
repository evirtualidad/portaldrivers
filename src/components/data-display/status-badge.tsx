import { cva, type VariantProps } from "class-variance-authority";
import { Circle } from "lucide-react";

import { cn } from "@/lib/utils";

const statusBadgeVariants = cva(
  "inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
  {
    variants: {
      status: {
        neutral: "border-border bg-secondary text-muted-foreground",
        info: "border-sky-500/25 bg-sky-500/10 text-sky-400",
        pending: "border-warning/25 bg-warning/10 text-warning",
        success: "border-success/25 bg-success/10 text-success",
        danger: "border-destructive/25 bg-destructive/10 text-destructive",
        blocked: "border-violet-500/25 bg-violet-500/10 text-violet-400",
      },
    },
    defaultVariants: { status: "neutral" },
  },
);

type StatusBadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof statusBadgeVariants> & {
    dot?: boolean;
  };

export function StatusBadge({
  status,
  dot = true,
  className,
  children,
  ...props
}: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ status }), className)} {...props}>
      {dot && <Circle className="size-1.5 fill-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
