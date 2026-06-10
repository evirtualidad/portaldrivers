"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import type { CandidateActionState } from "@/features/candidate/action-state";
import {
  candidateDatabaseError,
  candidateValidationError,
  getCandidateActionContext,
} from "@/features/candidate/server-utils";
import { documentUploadSchema } from "@/features/candidate/validation";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";

const allowedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);
const maxFileSize = 5 * 1024 * 1024;
const bucket = "candidate-documents";

function hasValidFileSignature(fileType: string, bytes: Uint8Array) {
  const startsWith = (signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);

  if (fileType === "application/pdf") {
    return startsWith([0x25, 0x50, 0x44, 0x46, 0x2d]);
  }
  if (fileType === "image/jpeg") {
    return startsWith([0xff, 0xd8, 0xff]);
  }
  if (fileType === "image/png") {
    return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }
  return false;
}

export async function uploadCandidateDocumentAction(
  _previousState: CandidateActionState,
  formData: FormData,
): Promise<CandidateActionState> {
  const parsed = documentUploadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return candidateValidationError(parsed.error);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Selecciona un archivo." };
  }
  if (file.size > maxFileSize) {
    return { status: "error", message: "El archivo no puede superar 5 MB." };
  }
  if (!allowedMimeTypes.has(file.type)) {
    return {
      status: "error",
      message: "Solo se permiten archivos PDF, JPG o PNG.",
    };
  }
  if (
    parsed.data.document_type === "profile_photo" &&
    !["image/jpeg", "image/png"].includes(file.type)
  ) {
    return {
      status: "error",
      message: "La foto de perfil debe ser JPG o PNG.",
    };
  }

  try {
    const { admin, userId } = await getCandidateActionContext();
    const extension =
      file.type === "application/pdf"
        ? "pdf"
        : file.type === "image/png"
          ? "png"
          : "jpg";
    const path = `${userId}/${parsed.data.document_type}/${randomUUID()}.${extension}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    if (!hasValidFileSignature(file.type, bytes)) {
      return {
        status: "error",
        message: "El contenido del archivo no coincide con su formato.",
      };
    }

    const { error: uploadError } = await admin.storage
      .from(bucket)
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false,
      });
    if (uploadError) throw uploadError;

    const { data, error: recordError } = await admin.rpc(
      "record_candidate_document_upload",
      {
        target_user_id: userId,
        target_document_type: parsed.data.document_type,
        target_file_url: path,
      },
    );

    if (recordError) {
      await admin.storage.from(bucket).remove([path]);
      throw recordError;
    }

    const result =
      data && typeof data === "object" && !Array.isArray(data)
        ? data
        : {};
    const previousFileUrl =
      typeof result.previous_file_url === "string"
        ? result.previous_file_url
        : null;
    const reopensReview = result.reopened_review === true;

    if (previousFileUrl && previousFileUrl !== path) {
      const { error: cleanupError } = await admin.storage
        .from(bucket)
        .remove([previousFileUrl]);
      if (cleanupError) {
        console.error("Failed to remove superseded candidate document", {
          path: previousFileUrl,
          error: cleanupError.message,
        });
      }
    }

    await processCandidateEmailQueueSafely();
    revalidatePath("/candidate/dashboard");
    revalidatePath("/candidate/documents");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/candidates");
    revalidatePath("/admin/candidates/[id]", "page");
    revalidatePath("/supervisor/dashboard");
    revalidatePath("/supervisor/candidates");
    return {
      status: "success",
      message: reopensReview
        ? "Documento actualizado. Tu solicitud volvió a revisión."
        : "Documento cargado correctamente.",
    };
  } catch (error) {
    return candidateDatabaseError(error instanceof Error ? error.message : "");
  }
}
