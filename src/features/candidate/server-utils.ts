import "server-only";

import type { z } from "zod";

import type { CandidateActionState } from "@/features/candidate/action-state";
import { requireRole } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export function candidateValidationError(error: z.ZodError): CandidateActionState {
  return {
    status: "error",
    message: "Revisa los campos marcados.",
    fieldErrors: error.flatten().fieldErrors,
  };
}

export function candidateDatabaseError(message: string): CandidateActionState {
  const normalized = message.toLowerCase();

  if (
    normalized.includes("duplicate key") ||
    normalized.includes("already registered") ||
    normalized.includes("already been registered")
  ) {
    return {
      status: "error",
      message:
        "Ya existe un candidato con el correo, DNI, teléfono, licencia o placa ingresados.",
    };
  }

  return {
    status: "error",
    message: "No fue posible completar la operación.",
  };
}

export async function getCandidateActionContext() {
  const access = await requireRole("CANDIDATE");

  if (!access.configured) {
    throw new Error("Supabase no está configurado.");
  }

  return {
    admin: createAdminClient(),
    userId: access.userId,
  };
}
