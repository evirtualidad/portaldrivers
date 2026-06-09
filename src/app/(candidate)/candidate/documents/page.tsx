import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { CheckCircle2, ShieldCheck } from "lucide-react";

import { StatusBadge } from "@/components/data-display/status-badge";
import { CandidateAttentionAlert } from "@/features/candidate/attention-alert";
import { getCandidatePortalAttention } from "@/features/candidate/attention-query";
import { CandidateReveal } from "@/features/candidate/candidate-reveal";
import {
  CandidateDocumentsManager,
  type CandidateDocumentView,
} from "@/features/candidate/documents-manager";
import { candidateDocumentTypes } from "@/features/candidate/constants";
import { candidateProfileLockedStatuses } from "@/features/candidate/presentation";
import { requireRole } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export const metadata = {
  title: "Documentos",
  robots: { index: false, follow: false },
};

export default async function CandidateDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { welcome } = await searchParams;
  const access = await requireRole("CANDIDATE");
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const { data: candidate, error: candidateError } = await admin
    .from("candidates")
    .select("id, current_status")
    .eq("user_id", access.userId)
    .single();
  if (candidateError) throw new Error("No fue posible cargar la solicitud.");

  const { data: documents, error: documentsError } = await admin
    .from("candidate_documents")
    .select("document_type, status, rejection_reason, updated_at, file_url")
    .eq("candidate_id", candidate.id)
    .in(
      "document_type",
      candidateDocumentTypes.map((document) => document.value),
    );
  if (documentsError) throw new Error("No fue posible cargar los documentos.");

  const views: CandidateDocumentView[] = await Promise.all(
    (documents ?? []).map(async (document) => {
      const { data } = await admin.storage
        .from("candidate-documents")
        .createSignedUrl(document.file_url, 600);
      return { ...document, signedUrl: data?.signedUrl ?? null };
    }),
  );
  const attention = await getCandidatePortalAttention(access.userId);
  const uploaded = new Set(views.map((document) => document.document_type)).size;
  const locked = candidateProfileLockedStatuses.includes(candidate.current_status);

  return (
    <div className="space-y-8">
      <CandidateReveal>
        <section className="relative overflow-hidden rounded-[28px] border bg-card p-6 candidate-surface sm:p-9">
          <div className="absolute -right-16 -top-20 size-56 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative">
            {welcome === "1" && (
              <StatusBadge status="info">Último paso del registro</StatusBadge>
            )}
            <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
              {locked ? "Consulta tus documentos" : "Completa tu expediente"}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              {locked
                ? "Tu expediente está protegido. Podrás reemplazar un archivo únicamente cuando RR. HH. solicite una corrección."
                : "Toma o selecciona tres imágenes claras. Te guiamos en cada paso y puedes reemplazarlas cuando sea necesario."}
            </p>

            <div className="mt-7 rounded-2xl border bg-background/70 p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold">Tu avance</span>
                <span className="text-muted-foreground">
                  {uploaded} de {candidateDocumentTypes.length} cargados
                </span>
              </div>
              <div
                className="mt-3 grid grid-cols-3 gap-1.5"
                role="progressbar"
                aria-valuenow={uploaded}
                aria-valuemin={0}
                aria-valuemax={candidateDocumentTypes.length}
              >
                {candidateDocumentTypes.map((document, index) => (
                  <span
                    key={document.value}
                    className={`h-2.5 rounded-full transition-colors ${
                      index < uploaded ? "bg-primary" : "bg-secondary"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl border bg-background/70 p-4">
                <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
                <div>
                  <p className="font-semibold">Tus archivos son privados</p>
                  <p className="mt-1 leading-5 text-muted-foreground">
                    Solo el equipo autorizado puede revisarlos.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border bg-background/70 p-4">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                <div>
                  <p className="font-semibold">Te avisaremos por correo</p>
                  <p className="mt-1 leading-5 text-muted-foreground">
                    Recibirás novedades sin entrar constantemente.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </CandidateReveal>

      {attention.documents && (
        <CandidateReveal delay={0.08}>
          <CandidateAttentionAlert
            title="Hay documentos que debes corregir"
            message={attention.message}
          />
        </CandidateReveal>
      )}
      {uploaded === candidateDocumentTypes.length && !attention.documents && (
        <CandidateReveal delay={0.08}>
          <div
            className="flex items-start gap-4 rounded-2xl border border-success/25 bg-success/10 p-5 candidate-surface"
            role="status"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-success/15">
              <CheckCircle2 className="size-5 text-success" />
            </span>
            <div>
              <p className="font-semibold">Ya cargaste todos tus documentos</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                El equipo te avisará cuando termine la validación o necesite una
                corrección.
              </p>
            </div>
          </div>
        </CandidateReveal>
      )}
      <CandidateDocumentsManager
        documents={views}
        locked={locked}
        correctionOnly={candidate.current_status === "observado"}
      />
    </div>
  );
}
