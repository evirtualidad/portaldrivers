import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
  className?: string;
};

const trendIcons = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  neutral: Minus,
};

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  trend,
  className,
}: StatCardProps) {
  const TrendIcon = trend ? trendIcons[trend.direction] : null;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </CardTitle>
        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary/10">
          <Icon className="size-[18px] text-primary" />
        </span>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold tracking-[-0.035em]">{value}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {trend && TrendIcon && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-medium",
                trend.direction === "up" && "text-success",
                trend.direction === "down" && "text-red-400",
                trend.direction === "neutral" && "text-muted-foreground",
              )}
            >
              <TrendIcon className="size-3.5" />
              {trend.value}
            </span>
          )}
          <span className="text-muted-foreground">{helper}</span>
        </div>
      </CardContent>
    </Card>
  );
}
