"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/features/admin/action-state";
import {
  databaseError,
  getAdminActionContext,
  validationError,
  writeAuditLog,
} from "@/features/admin/server-utils";
import {
  idSchema,
  supervisorCreateSchema,
  supervisorUpdateSchema,
} from "@/features/admin/validation";

const supervisorsPath = "/admin/supervisors";

export async function createSupervisorAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = supervisorCreateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      ban_duration: parsed.data.status === "active" ? "none" : "876000h",
      user_metadata: { full_name: parsed.data.full_name },
    });
    if (authError) throw authError;

    const supervisorId = authData.user.id;
    const { error: profileError } = await admin.from("users").insert({
      id: supervisorId,
      email: parsed.data.email,
      phone: parsed.data.phone,
      full_name: parsed.data.full_name,
      role: "FLEET_SUPERVISOR",
      status: parsed.data.status,
    });

    if (profileError) {
      await admin.auth.admin.deleteUser(supervisorId);
      throw profileError;
    }

    try {
      await writeAuditLog(
        admin,
        userId,
        "supervisor.created",
        "users",
        supervisorId,
        {
          email: parsed.data.email,
          full_name: parsed.data.full_name,
          status: parsed.data.status,
        },
      );
    } catch (auditError) {
      await admin.auth.admin.deleteUser(supervisorId);
      throw auditError;
    }
    revalidatePath(supervisorsPath);
    revalidatePath("/admin/fleets");
    return { status: "success", message: "Supervisor creado correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function updateSupervisorAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = supervisorUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { data: previous, error: previousError } = await admin
      .from("users")
      .select("id, full_name, phone, status")
      .eq("id", parsed.data.id)
      .eq("role", "FLEET_SUPERVISOR")
      .single();
    if (previousError) throw previousError;

    const { data, error } = await admin
      .from("users")
      .update({
        full_name: parsed.data.full_name,
        phone: parsed.data.phone,
        status: parsed.data.status,
      })
      .eq("id", parsed.data.id)
      .eq("role", "FLEET_SUPERVISOR")
      .select("id, full_name, phone, status")
      .single();
    if (error) throw error;

    const { error: authError } = await admin.auth.admin.updateUserById(data.id, {
      user_metadata: { full_name: data.full_name },
      ban_duration: data.status === "active" ? "none" : "876000h",
    });
    if (authError) {
      await admin
        .from("users")
        .update({
          full_name: previous.full_name,
          phone: previous.phone,
          status: previous.status,
        })
        .eq("id", previous.id);
      throw authError;
    }

    try {
      await writeAuditLog(admin, userId, "supervisor.updated", "users", data.id, {
        full_name: data.full_name,
        phone: data.phone,
        status: data.status,
      });
    } catch (auditError) {
      await admin.auth.admin.updateUserById(previous.id, {
        user_metadata: { full_name: previous.full_name },
        ban_duration: previous.status === "active" ? "none" : "876000h",
      });
      await admin
        .from("users")
        .update({
          full_name: previous.full_name,
          phone: previous.phone,
          status: previous.status,
        })
        .eq("id", previous.id);
      throw auditError;
    }
    revalidatePath(supervisorsPath);
    revalidatePath("/admin/fleets");
    return { status: "success", message: "Supervisor actualizado correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function deleteSupervisorAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { data: supervisor, error: readError } = await admin
      .from("users")
      .select("id, email, full_name, status")
      .eq("id", parsed.data.id)
      .eq("role", "FLEET_SUPERVISOR")
      .single();
    if (readError) throw readError;

    const { error: profileError } = await admin
      .from("users")
      .update({ status: "inactive" })
      .eq("id", supervisor.id)
      .eq("role", "FLEET_SUPERVISOR");
    if (profileError) throw profileError;

    const { error: authError } = await admin.auth.admin.updateUserById(
      supervisor.id,
      { ban_duration: "876000h" },
    );
    if (authError) {
      await admin
        .from("users")
        .update({ status: supervisor.status })
        .eq("id", supervisor.id);
      throw authError;
    }

    try {
      await writeAuditLog(
        admin,
        userId,
        "supervisor.deactivated",
        "users",
        supervisor.id,
        {
          email: supervisor.email,
          full_name: supervisor.full_name,
        },
      );
    } catch (auditError) {
      await admin.auth.admin.updateUserById(supervisor.id, {
        ban_duration: supervisor.status === "active" ? "none" : "876000h",
      });
      await admin
        .from("users")
        .update({ status: supervisor.status })
        .eq("id", supervisor.id);
      throw auditError;
    }

    revalidatePath(supervisorsPath);
    revalidatePath("/admin/fleets");
    return { status: "success", message: "Supervisor desactivado correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}
