import { SlidersHorizontal, X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FilterBarProps = {
  search?: ReactNode;
  children?: ReactNode;
  resultCount?: number;
  activeFilterCount?: number;
  onClear?: () => void;
  className?: string;
};

export function FilterBar({
  search,
  children,
  resultCount,
  activeFilterCount = 0,
  onClear,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        "portal-surface flex flex-col gap-3 rounded-2xl border bg-card p-3.5 lg:flex-row lg:items-center",
        className,
      )}
    >
      {search && <div className="w-full lg:max-w-sm">{search}</div>}
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <span className="inline-flex size-9 items-center justify-center text-muted-foreground">
          <SlidersHorizontal className="size-4" />
        </span>
        {children}
        {activeFilterCount > 0 && onClear && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X className="size-3.5" />
            Limpiar {activeFilterCount}
          </Button>
        )}
      </div>
      {typeof resultCount === "number" && (
        <p className="shrink-0 px-1 text-xs text-muted-foreground">
          {resultCount} {resultCount === 1 ? "resultado" : "resultados"}
        </p>
      )}
    </div>
  );
}
