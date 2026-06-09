import { LoaderCircle } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type LoadingStateProps = {
  variant?: "spinner" | "cards" | "table";
  label?: string;
  className?: string;
};

export function LoadingState({
  variant = "spinner",
  label = "Cargando contenido",
  className,
}: LoadingStateProps) {
  if (variant === "cards") {
    return (
      <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)} aria-label={label}>
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="portal-surface space-y-4 rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-36" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className={cn("portal-surface overflow-hidden rounded-2xl border bg-card", className)} aria-label={label}>
        <div className="grid grid-cols-4 gap-4 border-b bg-muted/30 p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-3 w-20" />
          ))}
        </div>
        {Array.from({ length: 4 }).map((_, row) => (
          <div key={row} className="grid grid-cols-4 gap-4 border-b p-4 last:border-0">
            {Array.from({ length: 4 }).map((_, cell) => (
              <Skeleton key={cell} className="h-4 w-full max-w-28" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "portal-surface flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-card/60",
        className,
      )}
      role="status"
    >
      <LoaderCircle className="size-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
