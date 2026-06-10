"use server";

import { redirect } from "next/navigation";

import { hasSupabaseAdminEnv } from "@/config/env";
import { hasGoogleIdentity } from "@/features/auth/google-identity";
import type { CandidateActionState } from "@/features/candidate/action-state";
import {
  candidateDatabaseError,
  candidateValidationError,
} from "@/features/candidate/server-utils";
import { candidateRegistrationSchema } from "@/features/candidate/validation";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";
import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";

export async function registerCandidateAction(
  _previousState: CandidateActionState,
  formData: FormData,
): Promise<CandidateActionState> {
  if (!hasSupabaseAdminEnv()) {
    return {
      status: "error",
      message: "El registro no está disponible porque Supabase no está configurado.",
    };
  }

  const parsed = candidateRegistrationSchema.safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) return candidateValidationError(parsed.error);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email || !hasGoogleIdentity(user)) {
    return {
      status: "error",
      message: "Debes ingresar con Google antes de crear tu perfil.",
    };
  }

  const data = parsed.data;
  const admin = createAdminClient();

  try {
    const { error } = await admin.rpc("register_candidate_profile", {
      target_user_id: user.id,
      target_email: user.email.toLowerCase(),
      target_full_name: data.full_name,
      target_phone: data.phone,
      target_dni: data.dni,
      target_city_id: data.city_id,
      target_fleet_id: data.fleet_id,
      target_license_number: data.license_number,
      target_vehicle_plate: data.vehicle_plate,
      target_vehicle_type: data.vehicle_type,
    });
    if (error) throw error;
  } catch (error) {
    return candidateDatabaseError(error instanceof Error ? error.message : "");
  }

  await processCandidateEmailQueueSafely();
  redirect("/candidate/documents?welcome=1");
}
