import {
  ArrowLeft,
  FileText,
  Mail,
  MapPin,
  Phone,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/data-display/status-badge";
import { DocumentPreviewDialog } from "@/components/data-display/document-preview-dialog";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CandidateDecisionControls,
  DocumentReviewControls,
} from "@/features/admin/candidates/review-controls";
import { getAdminCandidateDetail } from "@/features/admin/candidates/queries";
import { CandidateInfoCard } from "@/features/candidate/candidate-info-card";
import {
  candidateDocumentTypes,
  vehicleTypes,
} from "@/features/candidate/constants";
import {
  candidateStatusPresentation,
  documentStatusPresentation,
} from "@/features/candidate/presentation";
import {
  CandidateProcessTimeline,
  type CandidateHistoryItem,
} from "@/features/candidate/process-timeline";
import { CandidateComments } from "@/features/supervisor/candidates/candidate-comments";
import { requireAdmin } from "@/lib/permissions";

export const metadata = {
  title: "Expediente del candidato",
  robots: { index: false, follow: false },
};

export default async function AdminCandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const { id } = await params;
  const data = await getAdminCandidateDetail(id);
  if (!data) notFound();

  const {
    candidate,
    comments,
    documents,
    history,
    allRequiredDocumentsApproved,
  } = data;
  const currentStatus = candidateStatusPresentation[candidate.current_status];
  const vehicleType =
    vehicleTypes.find((type) => type.value === candidate.vehicle_type)?.label ??
    candidate.vehicle_type;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/admin/candidates">
          <ArrowLeft className="size-4" />
          Volver a candidatos
        </Link>
      </Button>

      <PageHeader
        eyebrow="Expediente de RR. HH."
        title={candidate.full_name}
        description={`DNI ${candidate.dni} · Registro ${formatDate(candidate.created_at)}`}
        actions={
          <StatusBadge status={currentStatus.tone}>
            {currentStatus.label}
          </StatusBadge>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CandidateInfoCard
          icon={Phone}
          label="Teléfono"
          value={candidate.phone}
        />
        <CandidateInfoCard
          icon={Mail}
          label="Correo"
          value={candidate.email ?? "No registrado"}
        />
        <CandidateInfoCard
          icon={MapPin}
          label="Asignación"
          value={`${candidate.city_name} · ${candidate.fleet_name}`}
        />
        <CandidateInfoCard
          icon={Truck}
          label="Vehículo"
          value={`${candidate.vehicle_plate} · ${vehicleType}`}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Decisión de RR. HH.</CardTitle>
          <CardDescription>
            Gestiona la situación del candidato. Las decisiones sensibles
            requieren justificación y todas quedan registradas en el historial.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CandidateDecisionControls
            candidateId={candidate.id}
            currentStatus={candidate.current_status}
            allDocumentsApproved={allRequiredDocumentsApproved}
          />
        </CardContent>
      </Card>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader>
            <CardTitle>Revisión documental</CardTitle>
            <CardDescription>
              Valida identidad, licencia y documentación del vehículo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {candidateDocumentTypes.map((type) => {
              const document = documents.find(
                (item) => item.document_type === type.value,
              );
              const status = document
                ? documentStatusPresentation[document.status]
                : null;

              return (
                <article
                  key={type.value}
                  className="space-y-4 rounded-lg border bg-background p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="rounded-lg border bg-card p-2">
                        <FileText className="size-4 text-primary" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium">{type.label}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {document
                            ? `Actualizado ${formatDate(document.updated_at)}`
                            : "El candidato aún no ha cargado este archivo."}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={status?.tone ?? "neutral"}>
                      {status?.label ?? "Sin cargar"}
                    </StatusBadge>
                  </div>

                  {document?.rejection_reason && (
                    <p className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {document.rejection_reason}
                    </p>
                  )}

                  {document && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      {document.signedUrl ? (
                        <DocumentPreviewDialog
                          url={document.signedUrl}
                          title={type.label}
                        />
                      ) : (
                        <p className="text-xs text-destructive">
                          No fue posible generar el enlace temporal.
                        </p>
                      )}
                      <DocumentReviewControls
                        candidateId={candidate.id}
                        documentId={document.id}
                        documentLabel={type.label}
                        currentStatus={document.status}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Línea del proceso</CardTitle>
            <CardDescription>
              Historial cronológico de las decisiones sobre el candidato.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CandidateProcessTimeline
              history={history as CandidateHistoryItem[]}
            />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Comentarios internos</CardTitle>
          <CardDescription>
            Contexto registrado por supervisores para el seguimiento de RR. HH.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CandidateComments
            candidateId={candidate.id}
            comments={comments}
            canComment={false}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-HN", {
    dateStyle: "medium",
  }).format(new Date(value));
}
