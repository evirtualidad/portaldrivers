import { AlertTriangle } from "lucide-react";

import { cn } from "@/lib/utils";

export function CandidateAttentionAlert({
  title,
  message,
  className,
}: {
  title: string;
  message?: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-2xl border border-warning/30 bg-warning/10 p-5 text-warning",
        className,
      )}
      role="alert"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-warning/15">
        <AlertTriangle className="size-5" />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        {message && (
          <p className="mt-1 text-sm leading-6 text-foreground/80">{message}</p>
        )}
      </div>
    </div>
  );
}
