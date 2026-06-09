import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  ListChecks,
  MessageCircleMore,
  Sparkles,
} from "lucide-react";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/data-display/status-badge";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { Button } from "@/components/ui/button";
import { getCandidateAttention } from "@/features/candidate/attention";
import { CandidateAttentionAlert } from "@/features/candidate/attention-alert";
import { CandidateReveal } from "@/features/candidate/candidate-reveal";
import { candidateDocumentTypes } from "@/features/candidate/constants";
import { candidateStatusPresentation } from "@/features/candidate/presentation";
import { cn } from "@/lib/utils";
import { requireRole } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export const metadata = {
  title: "Panel del candidato",
  robots: { index: false, follow: false },
};

export default async function CandidateDashboardPage() {
  const access = await requireRole("CANDIDATE");
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const { data: candidate, error } = await admin
    .from("candidates")
    .select("id, full_name, current_status")
    .eq("user_id", access.userId)
    .single();
  if (error) throw new Error("No fue posible cargar el panel.");

  const [{ data: documents }, { data: observation }] = await Promise.all([
    admin
      .from("candidate_documents")
      .select("document_type, status")
      .eq("candidate_id", candidate.id)
      .in(
        "document_type",
        candidateDocumentTypes.map((document) => document.value),
      ),
    admin
      .from("candidate_status_history")
      .select("comment")
      .eq("candidate_id", candidate.id)
      .eq("new_status", "observado")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const status = candidateStatusPresentation[candidate.current_status];
  const requiredTypes = new Set(
    candidateDocumentTypes.map((document) => document.value),
  );
  const requiredDocuments = (documents ?? []).filter((document) =>
    requiredTypes.has(
      document.document_type as (typeof candidateDocumentTypes)[number]["value"],
    ),
  );
  const uploadedTypes = new Set(
    requiredDocuments.map((document) => document.document_type),
  );
  const uploaded = uploadedTypes.size;
  const approved = requiredDocuments.filter(
    (document) => document.status === "approved",
  ).length;
  const rejected = requiredDocuments.filter(
    (document) => document.status === "rejected",
  ).length;
  const documentsByType = new Map(
    requiredDocuments.map((document) => [
      document.document_type,
      document.status,
    ]),
  );
  const attention = getCandidateAttention({
    status: candidate.current_status,
    latestComment: observation?.comment ?? null,
    documentStatuses: requiredDocuments.map((document) => document.status),
  });
  const missingDocuments = candidateDocumentTypes.length - uploaded;
  const pendingDocumentLabels = candidateDocumentTypes
    .filter((type) => !uploadedTypes.has(type.value))
    .map((type) => type.label);
  const isActivated = candidate.current_status === "activado";

  if (
    missingDocuments > 0 &&
    ["nuevo", "perfil_incompleto"].includes(candidate.current_status)
  ) {
    redirect("/candidate/documents?welcome=1");
  }

  return (
    <div className="space-y-7">
      <CandidateReveal>
        <section className="relative overflow-hidden rounded-[28px] border bg-card p-6 candidate-surface sm:p-9">
          <div className="absolute -right-16 -top-20 size-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-20 left-1/3 size-48 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={status.tone}>{status.label}</StatusBadge>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Sparkles className="size-3.5 text-violet-500" />
                Seguimiento personalizado
              </span>
            </div>
            <h1 className="mt-5 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
              {isActivated
                ? `¡Felicidades, ${candidate.full_name.split(" ")[0]}! Completaste el proceso.`
                : `Hola, ${candidate.full_name.split(" ")[0]}. Tu solicitud va por buen camino.`}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              {isActivated
                ? "Tu expediente fue aprobado y activado. Desde ahora permanece protegido en modo consulta."
                : "Te mostramos únicamente lo que importa ahora y te avisaremos por correo cuando haya novedades."}
            </p>
          </div>
        </section>
      </CandidateReveal>

      {(attention.profile || attention.documents) && (
        <CandidateReveal delay={0.06}>
          <CandidateAttentionAlert
            title="Tu solicitud necesita una corrección"
            message={attention.message}
            className="rounded-2xl p-5 candidate-surface"
          />
        </CandidateReveal>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <CandidateReveal delay={0.08}>
          <JourneyCard
            icon={Clock3}
            eyebrow="Estado actual"
            title={status.label}
            description={
              isActivated
                ? "Tu proceso de reclutamiento finalizó correctamente."
                : candidate.current_status === "observado"
                ? "El equipo encontró algo que debes actualizar."
                : "Tu expediente está avanzando dentro del proceso."
            }
            tone="coral"
          />
        </CandidateReveal>
        <CandidateReveal delay={0.12}>
          <JourneyCard
            icon={ArrowRight}
            eyebrow="Próximo paso"
            title={
              isActivated
                ? "Proceso completado"
                : attention.documents
                ? "Corregir documentos"
                : attention.profile
                  ? "Corregir tus datos"
                  : approved === candidateDocumentTypes.length
                    ? "Esperar el resultado"
                    : "Esperar la revisión"
            }
            description={
              isActivated
                ? "No necesitas realizar más acciones."
                : attention.profile || attention.documents
                ? "Completa la corrección indicada para continuar."
                : "No necesitas hacer nada; recibirás una notificación."
            }
            tone="violet"
          />
        </CandidateReveal>
        <CandidateReveal delay={0.16}>
          <JourneyCard
            icon={FileCheck2}
            eyebrow="Documentos pendientes"
            title={
              rejected > 0
                ? `${rejected} por corregir`
                : missingDocuments === 0
                  ? approved === candidateDocumentTypes.length
                    ? "Todos aprobados"
                    : "En revisión"
                : `${missingDocuments} por cargar`
            }
            description={
              rejected > 0
                ? "Revisa la observación y vuelve a cargar el archivo indicado."
                : pendingDocumentLabels.length
                  ? pendingDocumentLabels.join(", ")
                  : `${approved} de ${candidateDocumentTypes.length} ya fueron aprobados.`
            }
            tone="teal"
          />
        </CandidateReveal>
        <CandidateReveal delay={0.2}>
          <JourneyCard
            icon={MessageCircleMore}
            eyebrow="Observaciones"
            title={attention.message ? "Tienes una indicación" : "Sin observaciones"}
            description={
              attention.message ??
              "El equipo no ha solicitado cambios en este momento."
            }
            tone="amber"
          />
        </CandidateReveal>
      </section>

      <CandidateReveal delay={0.24}>
        <section className="grid gap-6 rounded-[28px] border bg-card p-6 candidate-surface lg:grid-cols-[1fr_0.75fr] lg:p-8">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <ListChecks className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Checklist
                </p>
                <h2 className="text-xl font-semibold">Tu solicitud, paso a paso</h2>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              <ChecklistItem label="Perfil completado" status="complete" />
              {candidateDocumentTypes.map((type) => (
                <ChecklistItem
                  key={type.value}
                  label={type.label}
                  status={getChecklistDocumentStatus(documentsByType.get(type.value))}
                />
              ))}
              <ChecklistItem
                label="Revisión del equipo"
                status={
                  approved === candidateDocumentTypes.length
                    ? "complete"
                    : rejected > 0
                      ? "blocked"
                      : "review"
                }
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-foreground p-5 text-background sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-60">
                Acción recomendada
              </p>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight">
                {isActivated
                  ? "Expediente completado"
                  : attention.profile
                  ? "Actualiza tus datos"
                  : attention.documents
                    ? "Corrige tus documentos"
                    : "Revisa tu expediente"}
              </h3>
              <p className="mt-3 text-sm leading-6 opacity-70">
                {isActivated
                  ? "Tus datos y documentos quedan disponibles para consulta, pero ya no pueden modificarse."
                  : attention.profile || attention.documents
                  ? "La indicación aparece destacada para que puedas resolverla rápidamente."
                  : "Puedes consultar tus archivos y datos siempre que lo necesites."}
              </p>
            </div>
            <div className="mt-6 grid gap-2">
              <Button
                asChild
                className="h-12 bg-primary text-white hover:bg-primary/90"
              >
                <Link
                  href={
                    attention.profile
                      ? "/candidate/profile"
                      : "/candidate/documents"
                  }
                >
                  {attention.profile ? "Revisar mis datos" : "Ver mis documentos"}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              {!attention.profile && (
                <Button
                  asChild
                  variant="ghost"
                  className="text-background/70 hover:bg-background/10 hover:text-background"
                >
                  <Link href="/candidate/profile">Ver mis datos</Link>
                </Button>
              )}
            </div>
          </div>
        </section>
      </CandidateReveal>
    </div>
  );
}

function JourneyCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  tone,
}: {
  icon: typeof Clock3;
  eyebrow: string;
  title: string;
  description: string;
  tone: "coral" | "violet" | "teal" | "amber";
}) {
  const tones = {
    coral: "bg-primary/10 text-primary",
    violet: "bg-violet-500/10 text-violet-500",
    teal: "bg-emerald-500/10 text-emerald-600",
    amber: "bg-amber-500/10 text-amber-600",
  };

  return (
    <article className="h-full rounded-2xl border bg-card p-5 candidate-surface">
      <span className={cn("flex size-10 items-center justify-center rounded-2xl", tones[tone])}>
        <Icon className="size-5" />
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
    </article>
  );
}

function ChecklistItem({
  label,
  status,
}: {
  label: string;
  status: "complete" | "review" | "attention" | "blocked" | "pending";
}) {
  const complete = status === "complete";
  const needsAttention = status === "attention";
  const underReview = status === "review";
  const statusLabel = complete
    ? "Aprobado"
    : needsAttention
      ? "Corregir"
      : underReview
        ? "En revisión"
        : status === "blocked"
          ? "En espera"
          : "Por cargar";

  return (
    <div className="flex items-center gap-3 rounded-xl border bg-background/70 px-4 py-3">
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full border text-muted-foreground",
          complete && "border-success bg-success text-white",
          needsAttention && "border-warning bg-warning/10 text-warning",
          underReview && "border-primary bg-primary/10 text-primary",
        )}
      >
        {needsAttention ? (
          <AlertCircle className="size-4" />
        ) : complete ? (
          <CheckCircle2 className="size-4" />
        ) : underReview ? (
          <Clock3 className="size-4" />
        ) : (
          <span className="size-2 rounded-full bg-current opacity-35" />
        )}
      </span>
      <span className="text-sm font-medium">{label}</span>
      <span
        className={cn(
          "ml-auto text-xs text-muted-foreground",
          needsAttention && "font-semibold text-warning",
          underReview && "text-primary",
        )}
      >
        {statusLabel}
      </span>
    </div>
  );
}

function getChecklistDocumentStatus(
  status: string | undefined,
): "complete" | "review" | "attention" | "pending" {
  if (status === "approved") return "complete";
  if (status === "rejected") return "attention";
  if (status === "pending") return "review";
  return "pending";
}
