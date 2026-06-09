"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { AdminActionState } from "@/features/admin/action-state";
import { requireRole } from "@/lib/permissions";
import { createClient } from "@/supabase/server";

const commentSchema = z.object({
  candidate_id: z.string().uuid(),
  comment: z
    .string()
    .trim()
    .min(3, "Escribe al menos 3 caracteres.")
    .max(2000, "El comentario no puede superar 2000 caracteres."),
});

export async function addCandidateCommentAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa el comentario.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) {
    return { status: "error", message: "Supabase no está configurado." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_candidate_comment", {
    target_candidate_id: parsed.data.candidate_id,
    target_comment: parsed.data.comment,
  });

  if (error) {
    return {
      status: "error",
      message: error.message.toLowerCase().includes("scope")
        ? "Ya no tienes acceso a este candidato."
        : "No fue posible guardar el comentario.",
    };
  }

  revalidatePath(`/supervisor/candidates/${parsed.data.candidate_id}`);
  revalidatePath(`/admin/candidates/${parsed.data.candidate_id}`);
  return { status: "success", message: "Comentario guardado." };
}
