import { CheckCircle2, Clock3 } from "lucide-react";

import { StatusBadge } from "@/components/data-display/status-badge";
import { candidateStatusPresentation } from "@/features/candidate/presentation";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database";

export type CandidateHistoryItem = {
  id: string;
  previous_status: Enums<"candidate_status"> | null;
  new_status: Enums<"candidate_status">;
  comment: string | null;
  created_at: string;
};

export function CandidateProcessTimeline({
  history,
}: {
  history: CandidateHistoryItem[];
}) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay cambios registrados.</p>;
  }

  return (
    <ol>
      {history.map((item, index) => {
        const presentation = candidateStatusPresentation[item.new_status];
        const isLatest = index === 0;
        const Icon = isLatest ? Clock3 : CheckCircle2;

        return (
          <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < history.length - 1 && (
              <span
                className="absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px bg-border"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background",
                isLatest && "border-primary text-primary ring-4 ring-primary/10",
              )}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={presentation.tone}>{presentation.label}</StatusBadge>
                <time className="text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat("es-HN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(item.created_at))}
                </time>
              </div>
              {item.comment && (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.comment.replace(/^\[(perfil|documentos)\]\s*/i, "")}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
