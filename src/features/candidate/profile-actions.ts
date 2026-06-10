"use server";

import { revalidatePath } from "next/cache";

import type { CandidateActionState } from "@/features/candidate/action-state";
import {
  candidateDatabaseError,
  candidateValidationError,
  getCandidateActionContext,
} from "@/features/candidate/server-utils";
import { candidateProfileSchema } from "@/features/candidate/validation";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";

export async function updateCandidateProfileAction(
  _previousState: CandidateActionState,
  formData: FormData,
): Promise<CandidateActionState> {
  const parsed = candidateProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return candidateValidationError(parsed.error);

  try {
    const { admin, userId } = await getCandidateActionContext();
    const { data: reopensReview, error } = await admin.rpc(
      "update_candidate_profile",
      {
        target_user_id: userId,
        target_full_name: parsed.data.full_name,
        target_phone: parsed.data.phone,
        target_dni: parsed.data.dni,
        target_license_number: parsed.data.license_number,
        target_vehicle_plate: parsed.data.vehicle_plate,
        target_vehicle_type: parsed.data.vehicle_type,
      },
    );
    if (error) throw error;

    await processCandidateEmailQueueSafely();
    revalidatePath("/candidate/dashboard");
    revalidatePath("/candidate/profile");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/candidates");
    revalidatePath("/admin/candidates/[id]", "page");
    revalidatePath("/supervisor/dashboard");
    revalidatePath("/supervisor/candidates");
    return {
      status: "success",
      message: reopensReview
        ? "Perfil actualizado. Tu solicitud volvió a revisión."
        : "Perfil actualizado correctamente.",
    };
  } catch (error) {
    return candidateDatabaseError(error instanceof Error ? error.message : "");
  }
}
