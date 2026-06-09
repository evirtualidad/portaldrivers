import "server-only";

import { redirect } from "next/navigation";

import { hasSupabaseEnv } from "@/config/env";
import { roleHome } from "@/config/roles";
import { hasGoogleIdentity } from "@/features/auth/google-identity";
import { createClient } from "@/supabase/server";

export async function redirectAuthenticatedUser() {
  if (!hasSupabaseEnv()) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.status === "active") {
    redirect(roleHome[profile.role]);
  }

  if (!profile && hasGoogleIdentity(user) && user.email) {
    redirect("/candidate/register");
  }
}
