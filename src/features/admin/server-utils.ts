import "server-only";

import type { z } from "zod";

import type { AdminActionState } from "@/features/admin/action-state";
import { requireAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";
import type { Json } from "@/types/database";

export async function getAdminActionContext() {
  const access = await requireAdmin();

  if (!access.configured) {
    throw new Error("Supabase no está configurado.");
  }

  return {
    admin: createAdminClient(),
    userId: access.userId,
  };
}

export function validationError(error: z.ZodError): AdminActionState {
  return {
    status: "error",
    message: "Revisa los campos marcados.",
    fieldErrors: error.flatten().fieldErrors,
  };
}

export function databaseError(message: string): AdminActionState {
  if (message.includes("duplicate key")) {
    return {
      status: "error",
      message: "Ya existe un registro con esos datos.",
    };
  }

  if (
    message.toLowerCase().includes("already registered") ||
    message.toLowerCase().includes("already been registered")
  ) {
    return {
      status: "error",
      message: "Ya existe una cuenta con ese correo electrónico.",
    };
  }

  if (message.includes("violates foreign key")) {
    return {
      status: "error",
      message: "El registro está relacionado con otros datos y no puede eliminarse.",
    };
  }

  if (message.toLowerCase().includes("assigned candidates")) {
    return {
      status: "error",
      message: "No puedes quitar una ciudad que todavía tiene candidatos asignados.",
    };
  }

  return {
    status: "error",
    message: "No fue posible completar la operación.",
  };
}

export async function writeAuditLog(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Json = {},
) {
  const { error } = await admin.from("audit_logs").insert({
    user_id: userId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata,
  });

  if (error) {
    throw new Error(`Audit log failed: ${error.message}`);
  }
}
