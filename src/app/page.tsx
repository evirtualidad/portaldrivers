import { StatusBadge } from "@/components/data-display/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CandidateGoogleLogin } from "@/features/auth/candidate-google-login";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";
import { CandidatePublicShell } from "@/features/candidate/candidate-public-shell";

export const metadata = {
  title: "Acceso del candidato",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await redirectAuthenticatedUser();
  const { error } = await searchParams;

  return (
    <CandidatePublicShell>
      <Card className="mx-auto w-full max-w-xl rounded-[28px] candidate-surface">
        <CardHeader className="p-6 sm:p-8">
          <StatusBadge status="info">Acceso del candidato</StatusBadge>
          <CardTitle className="mt-4 text-3xl tracking-[-0.04em] sm:text-4xl">
            Entra con Google y sigue tu proceso
          </CardTitle>
          <CardDescription className="text-base leading-7">
            Valida tu correo, completa tu solicitud y recibe las novedades de tu
            proceso en un solo lugar.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0 sm:p-8 sm:pt-0">
          {error && (
            <p
              className="mb-4 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              role="alert"
            >
              {error === "staff_account"
                ? "Esta cuenta pertenece al personal y no puede ingresar al portal de candidatos."
                : error === "inactive"
                  ? "Tu cuenta no está activa. Contacta al equipo de reclutamiento."
                  : "No fue posible ingresar con Google. Inténtalo nuevamente."}
            </p>
          )}
          <CandidateGoogleLogin />
        </CardContent>
      </Card>
    </CandidatePublicShell>
  );
}
