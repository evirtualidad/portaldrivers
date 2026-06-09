import { AlertCircle, CheckCircle2 } from "lucide-react";

import type { CandidateActionState } from "@/features/candidate/action-state";
import { cn } from "@/lib/utils";

export function CandidateActionFeedback({
  state,
}: {
  state: CandidateActionState;
}) {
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

export function CandidateFieldError({
  state,
  name,
}: {
  state: CandidateActionState;
  name: string;
}) {
  const message = state.fieldErrors?.[name]?.[0];
  return message ? <p className="text-xs text-destructive">{message}</p> : null;
}
