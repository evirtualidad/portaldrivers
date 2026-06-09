"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getSiteUrl, hasSupabaseEnv } from "@/config/env";
import { roleHome } from "@/config/roles";
import type { LoginState } from "@/features/auth/action-state";
import { createClient } from "@/supabase/server";

const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido.").toLowerCase(),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
  portal: z.enum(["admin", "supervisor"]),
});

function getStaffDestination(role: "FLEET_SUPERVISOR" | "ADMIN", next?: string) {
  const allowedPrefix = role === "ADMIN" ? "/admin" : "/supervisor";
  return next?.startsWith(`${allowedPrefix}/`) || next === allowedPrefix
    ? next
    : roleHome[role];
}

export async function staffLoginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!hasSupabaseEnv()) {
    return { status: "error", message: "Supabase no está configurado." };
  }

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa tus credenciales.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      status: "error",
      message: "Correo o contraseña incorrectos.",
    };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", data.user.id)
    .single();

  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return { status: "error", message: "La cuenta no está activa." };
  }

  if (profile.role === "CANDIDATE") {
    await supabase.auth.signOut();
    return {
      status: "error",
      message: "Los candidatos deben ingresar con Google.",
    };
  }

  const expectedRole =
    parsed.data.portal === "admin" ? "ADMIN" : "FLEET_SUPERVISOR";
  if (profile.role !== expectedRole) {
    await supabase.auth.signOut();
    return {
      status: "error",
      message:
        expectedRole === "ADMIN"
          ? "Esta cuenta no tiene acceso administrativo."
          : "Esta cuenta no tiene acceso de supervisor.",
    };
  }

  const next = formData.get("next");
  redirect(
    getStaffDestination(
      profile.role,
      typeof next === "string" ? next : undefined,
    ),
  );
}

export async function signInCandidateWithGoogleAction() {
  if (!hasSupabaseEnv()) redirect("/?error=configuration");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/candidate/dashboard`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) redirect("/?error=oauth");
  redirect(data.url);
}

export async function logoutAction(formData: FormData) {
  const requestedDestination = formData.get("destination");
  const destination =
    requestedDestination === "/admin" ||
    requestedDestination === "/supervisor"
      ? requestedDestination
      : "/";

  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  redirect(destination);
}
