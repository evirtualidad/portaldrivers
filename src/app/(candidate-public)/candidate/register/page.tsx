import Link from "next/link";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/data-display/status-badge";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { hasSupabaseAdminEnv } from "@/config/env";
import { hasGoogleIdentity } from "@/features/auth/google-identity";
import { CandidatePublicShell } from "@/features/candidate/candidate-public-shell";
import { CandidateRegistrationForm } from "@/features/candidate/registration-form";
import { createAdminClient } from "@/supabase/admin";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";
import { createClient } from "@/supabase/server";

export const metadata = { title: "Registro de candidato" };
export const dynamic = "force-dynamic";

export default async function CandidateRegisterPage() {
  if (!hasSupabaseAdminEnv()) {
    return (
      <CandidatePublicShell>
        <ConfigurationRequired />
      </CandidatePublicShell>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email || !hasGoogleIdentity(user)) {
    redirect("/");
  }

  const admin = createAdminClient();
  const { data: existingProfile } = await admin
    .from("users")
    .select("role, status")
    .eq("id", user.id)
    .maybeSingle();
  if (existingProfile) {
    redirect(
      existingProfile.role === "CANDIDATE"
        ? "/candidate/dashboard"
        : existingProfile.role === "ADMIN"
          ? "/admin/dashboard"
          : "/supervisor/dashboard",
    );
  }

  const [
    { data: cities, error: cityError },
    { data: fleets, error: fleetError },
  ] = await Promise.all([
      admin.from("cities").select("id, name").eq("status", "active").order("name"),
      admin
        .from("fleets")
        .select("id, name, city_id")
        .eq("status", "active")
        .order("name"),
    ]);
  if (cityError || fleetError) {
    throw new Error("No fue posible cargar las opciones de registro.");
  }
  const cityIdsByFleet = await getFleetCityIds(admin, fleets ?? []);

  return (
    <CandidatePublicShell
      action={
        <Button asChild variant="ghost" size="sm">
          <Link href="/">Ya tengo cuenta</Link>
        </Button>
      }
    >
      <Card className="mx-auto w-full max-w-3xl rounded-[28px] candidate-surface">
        <CardHeader className="p-6 sm:p-8">
          <StatusBadge status="info">Tu solicitud comienza aquí</StatusBadge>
          <CardTitle className="mt-4 text-3xl tracking-[-0.04em] sm:text-4xl">
            Cuéntanos sobre ti
          </CardTitle>
          <CardDescription className="max-w-2xl text-base leading-7">
            Te guiaremos paso a paso. Son solo tres secciones y podrás revisar todo
            antes de enviar tu información.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0 sm:p-8 sm:pt-0">
          <CandidateRegistrationForm
            cities={cities ?? []}
            email={user.email}
            defaultName={
              typeof user.user_metadata.full_name === "string"
                ? user.user_metadata.full_name
                : ""
            }
            fleets={(fleets ?? []).map((fleet) => ({
              ...fleet,
              city_ids: cityIdsByFleet.get(fleet.id) ?? [],
            }))}
          />
        </CardContent>
      </Card>
    </CandidatePublicShell>
  );
}
