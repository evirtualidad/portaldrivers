import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { hasSupabaseEnv } from "@/config/env";
import { roleHome } from "@/config/roles";
import { createClient } from "@/supabase/server";
import type { UserRole } from "@/types";

export const requireRole = cache(async (role: UserRole) => {
  if (!hasSupabaseEnv()) return { configured: false as const };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      role === "CANDIDATE"
        ? "/"
        : role === "ADMIN"
          ? `/admin?next=${encodeURIComponent("/admin/dashboard")}`
          : `/supervisor?next=${encodeURIComponent("/supervisor/dashboard")}`,
    );
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (!profile || profile.status !== "active") {
    redirect(role === "CANDIDATE" ? "/" : role === "ADMIN" ? "/admin" : "/supervisor");
  }

  if (profile.role !== role) {
    redirect(roleHome[profile.role]);
  }

  return { configured: true as const, userId: user.id };
});
