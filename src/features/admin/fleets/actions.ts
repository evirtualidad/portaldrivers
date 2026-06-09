"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/features/admin/action-state";
import {
  databaseError,
  getAdminActionContext,
  validationError,
} from "@/features/admin/server-utils";
import { fleetSchema, idSchema } from "@/features/admin/validation";

const fleetsPath = "/admin/fleets";

function parseFleetForm(formData: FormData) {
  return fleetSchema.safeParse({
    ...Object.fromEntries(formData),
    city_ids: formData.getAll("city_ids"),
  });
}

export async function createFleetAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = parseFleetForm(formData);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_create_fleet", {
      target_actor_id: userId,
      target_name: parsed.data.name,
      target_supervisor_id: parsed.data.supervisor_id,
      target_status: parsed.data.status,
      target_city_ids: parsed.data.city_ids,
    });
    if (error) throw error;
    revalidateFleets();
    return { status: "success", message: "Flota creada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function updateFleetAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = parseFleetForm(formData);
  if (!parsed.success || !parsed.data.id) {
    return parsed.success
      ? { status: "error", message: "Flota inválida." }
      : validationError(parsed.error);
  }

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_update_fleet", {
      target_actor_id: userId,
      target_fleet_id: parsed.data.id,
      target_name: parsed.data.name,
      target_supervisor_id: parsed.data.supervisor_id,
      target_status: parsed.data.status,
      target_city_ids: parsed.data.city_ids,
    });
    if (error) throw error;
    revalidateFleets();
    return { status: "success", message: "Flota actualizada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function deleteFleetAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_delete_fleet", {
      target_actor_id: userId,
      target_fleet_id: parsed.data.id,
    });
    if (error) throw error;
    revalidateFleets();
    return { status: "success", message: "Flota eliminada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

function revalidateFleets() {
  revalidatePath(fleetsPath);
  revalidatePath("/admin/dashboard");
  revalidatePath("/supervisor", "layout");
  revalidatePath("/candidate/register");
}
