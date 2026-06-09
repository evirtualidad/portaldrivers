"use server";

import { revalidatePath } from "next/cache";

import type { AdminActionState } from "@/features/admin/action-state";
import {
  databaseError,
  getAdminActionContext,
  validationError,
} from "@/features/admin/server-utils";
import { citySchema, idSchema } from "@/features/admin/validation";

const citiesPath = "/admin/cities";

export async function createCityAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = citySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_create_city", {
      target_actor_id: userId,
      target_name: parsed.data.name,
      target_status: parsed.data.status,
    });
    if (error) throw error;
    revalidateCities();
    return { status: "success", message: "Ciudad creada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function updateCityAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = citySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !parsed.data.id) {
    return parsed.success
      ? { status: "error", message: "Ciudad inválida." }
      : validationError(parsed.error);
  }

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_update_city", {
      target_actor_id: userId,
      target_city_id: parsed.data.id,
      target_name: parsed.data.name,
      target_status: parsed.data.status,
    });
    if (error) throw error;
    revalidateCities();
    return { status: "success", message: "Ciudad actualizada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

export async function deleteCityAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { admin, userId } = await getAdminActionContext();
    const { error } = await admin.rpc("admin_delete_city", {
      target_actor_id: userId,
      target_city_id: parsed.data.id,
    });
    if (error) throw error;
    revalidateCities();
    return { status: "success", message: "Ciudad eliminada correctamente." };
  } catch (error) {
    return databaseError(error instanceof Error ? error.message : "");
  }
}

function revalidateCities() {
  revalidatePath(citiesPath);
  revalidatePath("/admin/fleets");
  revalidatePath("/candidate/register");
}
