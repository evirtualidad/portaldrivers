import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { hasSupabaseAdminEnv } from "@/config/env";
import { roleHome } from "@/config/roles";
import { createClient } from "@/supabase/server";

export type AdminAccess =
  | { configured: false }
  | { configured: true; userId: string };

export const requireAdmin = cache(async (): Promise<AdminAccess> => {
  if (!hasSupabaseAdminEnv()) {
    return { configured: false };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin?next=/admin/dashboard");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") {
    redirect("/admin");
  }

  if (profile.role !== "ADMIN") {
    redirect(roleHome[profile.role]);
  }

  return { configured: true, userId: user.id };
});
