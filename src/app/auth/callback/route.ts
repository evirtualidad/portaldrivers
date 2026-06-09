import { NextResponse } from "next/server";

import { hasGoogleIdentity } from "@/features/auth/google-identity";
import { createClient } from "@/supabase/server";

function candidateDestination(next: string | null) {
  return next?.startsWith("/candidate/") ? next : "/candidate/dashboard";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");
  const loginUrl = new URL("/", url.origin);

  if (!code || oauthError) {
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  if (!hasGoogleIdentity(data.user) || !data.user.email) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("role, status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  if (!profile) {
    return NextResponse.redirect(new URL("/candidate/register", url.origin));
  }

  if (profile.role !== "CANDIDATE") {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "staff_account");
    return NextResponse.redirect(loginUrl);
  }

  if (profile.status !== "active") {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "inactive");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(
    new URL(candidateDestination(url.searchParams.get("next")), url.origin),
  );
}
