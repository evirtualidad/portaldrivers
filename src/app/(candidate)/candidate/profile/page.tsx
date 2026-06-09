import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { CandidateAttentionAlert } from "@/features/candidate/attention-alert";
import { getCandidatePortalAttention } from "@/features/candidate/attention-query";
import { CandidateReveal } from "@/features/candidate/candidate-reveal";
import {
  CandidateProfileForm,
  type CandidateProfileValues,
} from "@/features/candidate/profile-form";
import { candidateProfileLockedStatuses } from "@/features/candidate/presentation";
import { requireRole } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export const metadata = {
  title: "Mi perfil",
  robots: { index: false, follow: false },
};

export default async function CandidateProfilePage() {
  const access = await requireRole("CANDIDATE");
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const { data: candidate, error } = await admin
    .from("candidates")
    .select(
      "full_name, email, phone, dni, license_number, vehicle_plate, vehicle_type, current_status, city_id, fleet_id",
    )
    .eq("user_id", access.userId)
    .single();
  if (error) throw new Error("No fue posible cargar el perfil.");

  const [{ data: city }, { data: fleet }] = await Promise.all([
    admin.from("cities").select("name").eq("id", candidate.city_id).single(),
    admin.from("fleets").select("name").eq("id", candidate.fleet_id).single(),
  ]);
  const profile: CandidateProfileValues = {
    ...candidate,
    cityName: city?.name ?? "No disponible",
    fleetName: fleet?.name ?? "No disponible",
  };
  const attention = await getCandidatePortalAttention(access.userId);

  return (
    <div className="space-y-8">
      <CandidateReveal>
        <section className="relative overflow-hidden rounded-[28px] border bg-card p-6 candidate-surface sm:p-9">
          <div className="absolute -right-16 -top-20 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-semibold text-primary">Tus datos</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
              Todo empieza con información correcta
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Revisa con calma tus datos personales y del vehículo. Puedes
              actualizarlos mientras tu solicitud esté abierta.
            </p>
          </div>
        </section>
      </CandidateReveal>
      {attention.profile && (
        <CandidateReveal delay={0.08}>
          <CandidateAttentionAlert
            title="Hay información del perfil por corregir"
            message={attention.message}
          />
        </CandidateReveal>
      )}
      <CandidateReveal delay={0.12}>
        <CandidateProfileForm
          profile={profile}
          locked={
            candidateProfileLockedStatuses.includes(candidate.current_status) ||
            (candidate.current_status === "observado" && !attention.profile)
          }
        />
      </CandidateReveal>
    </div>
  );
}
