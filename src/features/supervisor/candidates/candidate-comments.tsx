"use client";

import { MessageSquareText, Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { initialAdminActionState } from "@/features/admin/action-state";
import { ActionFeedback, FieldError } from "@/features/admin/components/action-feedback";
import { addCandidateCommentAction } from "@/features/supervisor/candidates/comment-actions";

export type CandidateCommentItem = {
  id: string;
  comment: string;
  created_at: string;
  author_name: string;
};

export function CandidateComments({
  candidateId,
  comments,
  canComment,
}: {
  candidateId: string;
  comments: CandidateCommentItem[];
  canComment: boolean;
}) {
  const [state, action, pending] = useActionState(
    addCandidateCommentAction,
    initialAdminActionState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);

  return (
    <div className="space-y-4">
      {canComment && (
        <form ref={formRef} action={action} className="space-y-3 rounded-2xl border bg-background p-4">
          <input type="hidden" name="candidate_id" value={candidateId} />
          <Textarea
            name="comment"
            placeholder="Añade contexto útil para el seguimiento del candidato..."
            maxLength={2000}
            required
          />
          <FieldError state={state} name="comment" />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ActionFeedback state={state} />
            <Button type="submit" disabled={pending} className="sm:ml-auto">
              <Send className="size-4" />
              {pending ? "Guardando..." : "Guardar comentario"}
            </Button>
          </div>
        </form>
      )}

      {comments.length ? (
        <div className="space-y-3">
          {comments.map((comment) => (
            <article key={comment.id} className="rounded-2xl border bg-background p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <MessageSquareText className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-semibold">{comment.author_name}</p>
                    <time className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("es-HN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(comment.created_at))}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {comment.comment}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">
          Aún no hay comentarios internos para este expediente.
        </p>
      )}
    </div>
  );
}
