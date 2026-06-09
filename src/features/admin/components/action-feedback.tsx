import { AlertCircle, CheckCircle2 } from "lucide-react";

import type { AdminActionState } from "@/features/admin/action-state";
import { cn } from "@/lib/utils";

export function ActionFeedback({ state }: { state: AdminActionState }) {
  if (state.status === "idle" || !state.message) return null;

  const Icon = state.status === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm",
        state.status === "success"
          ? "border-success/25 bg-success/10 text-success"
          : "border-destructive/25 bg-destructive/10 text-destructive",
      )}
      role={state.status === "error" ? "alert" : "status"}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{state.message}</span>
    </div>
  );
}

export function FieldError({
  state,
  name,
}: {
  state: AdminActionState;
  name: string;
}) {
  const message = state.fieldErrors?.[name]?.[0];
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}
