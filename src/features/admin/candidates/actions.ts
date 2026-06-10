"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/features/admin/action-state";
import { validationError } from "@/features/admin/server-utils";
import {
  candidateDecisionSchema,
  documentReviewSchema,
} from "@/features/admin/candidates/validation";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";
import { requireAdmin } from "@/lib/permissions";
import { createClient } from "@/supabase/server";

function reviewError(message: string): AdminActionState {
  const normalized = message.toLowerCase();
  if (
    normalized.includes("could not find the function") ||
    normalized.includes("schema cache")
  ) {
    return {
      status: "error",
      message:
        "La base de datos aún no tiene las funciones de FASE 7. Ejecuta supabase/schema.sql en Supabase.",
    };
  }
  if (normalized.includes("all required documents")) {
    return {
      status: "error",
      message: "Debes aprobar los tres documentos requeridos antes de aprobar al candidato.",
    };
  }
  if (normalized.includes("under review")) {
    return {
      status: "error",
      message: "El candidato debe estar en revisión antes de aprobarse.",
    };
  }
  if (normalized.includes("only approved")) {
    return {
      status: "error",
      message: "Solo un candidato aprobado puede activarse.",
    };
  }
  if (normalized.includes("already has")) {
    return { status: "error", message: "El candidato ya tiene ese estado." };
  }

  return { status: "error", message: "No fue posible completar la revisión." };
}

async function getAuthenticatedAdminClient() {
  const access = await requireAdmin();
  if (!access.configured) return null;
  return createClient();
}

export async function reviewCandidateDocumentAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = documentReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);
  if (
    parsed.data.status === "rejected" &&
    (!parsed.data.comment || parsed.data.comment.length < 3)
  ) {
    return {
      status: "error",
      message: "Escribe el motivo del rechazo.",
      fieldErrors: { comment: ["El motivo debe tener al menos 3 caracteres."] },
    };
  }

  const supabase = await getAuthenticatedAdminClient();
  if (!supabase) return { status: "error", message: "Supabase no está configurado." };

  const { error } = await supabase.rpc("review_candidate_document", {
    target_document_id: parsed.data.document_id,
    review_status: parsed.data.status,
    review_comment: parsed.data.comment,
  });
  if (error) return reviewError(error.message);

  if (parsed.data.status === "rejected") {
    const { data: candidate } = await supabase
      .from("candidates")
      .select("current_status")
      .eq("id", parsed.data.candidate_id)
      .single();

    if (candidate?.current_status === "activado") {
      const { error: reopenError } = await supabase.rpc(
        "transition_candidate_status",
        {
          target_candidate_id: parsed.data.candidate_id,
          target_status: "observado",
          decision_comment: `[Documentos] Documento rechazado: ${parsed.data.comment}`,
        },
      );
      if (reopenError) return reviewError(reopenError.message);
    }
  }

  await processCandidateEmailQueueSafely();
  revalidatePath("/admin/candidates");
  revalidatePath(`/admin/candidates/${parsed.data.candidate_id}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/candidate", "layout");
  revalidatePath("/candidate/documents");
  revalidatePath("/candidate/dashboard");
  revalidatePath(`/supervisor/candidates/${parsed.data.candidate_id}`);
  revalidatePath("/supervisor/dashboard");
  return { status: "success", message: "Documento revisado correctamente." };
}

export async function transitionCandidateStatusAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = candidateDecisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await getAuthenticatedAdminClient();
  if (!supabase) return { status: "error", message: "Supabase no está configurado." };

  const decisionComment =
    parsed.data.status === "observado"
      ? `[${parsed.data.attention_area === "documents" ? "Documentos" : "Perfil"}] ${parsed.data.comment}`
      : parsed.data.status === "aprobado"
        ? "Expediente aprobado por RR. HH."
        : parsed.data.status === "activado"
          ? "Candidato activado por RR. HH."
          : parsed.data.comment;

  const { error } = await supabase.rpc("transition_candidate_status", {
    target_candidate_id: parsed.data.candidate_id,
    target_status: parsed.data.status,
    decision_comment: decisionComment,
  });
  if (error) return reviewError(error.message);

  await processCandidateEmailQueueSafely();
  revalidatePath("/admin/candidates");
  revalidatePath(`/admin/candidates/${parsed.data.candidate_id}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/candidate", "layout");
  revalidatePath("/candidate/dashboard");
  revalidatePath("/candidate/documents");
  revalidatePath("/candidate/profile");
  revalidatePath("/supervisor/candidates");
  revalidatePath(`/supervisor/candidates/${parsed.data.candidate_id}`);
  revalidatePath("/supervisor/dashboard");
  return { status: "success", message: "Estado actualizado correctamente." };
}
