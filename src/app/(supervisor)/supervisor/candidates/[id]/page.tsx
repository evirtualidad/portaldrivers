import { ArrowLeft, FileText, Mail, MapPin, Phone, Truck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/data-display/status-badge";
import { DocumentPreviewDialog } from "@/components/data-display/document-preview-dialog";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { candidateDocumentTypes } from "@/features/candidate/constants";
import { CandidateInfoCard } from "@/features/candidate/candidate-info-card";
import {
  candidateStatusPresentation,
  documentStatusPresentation,
} from "@/features/candidate/presentation";
import { getSupervisorRequests } from "@/features/internal-requests/queries";
import {
  getInternalRequestTypeLabel,
  internalRequestStatusPresentation,
} from "@/features/internal-requests/constants";
import {
  CreateRequestDialog,
  type RequestFleetOption,
} from "@/features/internal-requests/supervisor-request-manager";
import {
  CandidateProcessTimeline,
  type CandidateHistoryItem,
} from "@/features/candidate/process-timeline";
import { getSupervisorCandidateData } from "@/features/supervisor/candidates/queries";
import { CandidateComments } from "@/features/supervisor/candidates/candidate-comments";
import { requireRole } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";
import { createClient } from "@/supabase/server";
import { getFleetCityIds } from "@/supabase/queries/fleet-cities";

export const metadata = {
  title: "Detalle del candidato",
  robots: { index: false, follow: false },
};

export default async function SupervisorCandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireRole("FLEET_SUPERVISOR");
  if (!access.configured) return <ConfigurationRequired />;

  const { id } = await params;
  const candidateData = await getSupervisorCandidateData(access.userId);
  const candidate = candidateData.candidates.find((item) => item.id === id);
  if (!candidate) notFound();

  const supabase = await createClient();
  const [
    historyResult,
    documentsResult,
    commentsResult,
    requests,
    citiesResult,
    fleetsResult,
  ] = await Promise.all([
    supabase
      .from("candidate_status_history")
      .select("id, previous_status, new_status, comment, created_at")
      .eq("candidate_id", candidate.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("candidate_documents")
      .select("id, document_type, file_url, status, rejection_reason, updated_at")
      .eq("candidate_id", candidate.id)
      .in(
        "document_type",
        candidateDocumentTypes.map((document) => document.value),
      ),
    supabase
      .from("candidate_comments")
      .select("id, author_id, comment, created_at")
      .eq("candidate_id", candidate.id)
      .order("created_at", { ascending: false }),
    getSupervisorRequests(),
    supabase.from("cities").select("id, name").eq("status", "active").order("name"),
    supabase
      .from("fleets")
      .select("id, name, city_id")
      .eq("status", "active")
      .order("name"),
  ]);

  if (
    historyResult.error ||
    documentsResult.error ||
    commentsResult.error ||
    citiesResult.error ||
    fleetsResult.error
  ) {
    throw new Error("No fue posible cargar el detalle del candidato.");
  }

  const cityIdsByFleet = await getFleetCityIds(
    supabase,
    fleetsResult.data ?? [],
  );
  const requestFleets: RequestFleetOption[] = (fleetsResult.data ?? []).map(
    (fleet) => ({
      ...fleet,
      city_ids: cityIdsByFleet.get(fleet.id) ?? [],
    }),
  );

  const admin = createAdminClient();
  const commentAuthorIds = [
    ...new Set((commentsResult.data ?? []).map((comment) => comment.author_id)),
  ];
  const { data: commentAuthors, error: commentAuthorsError } =
    commentAuthorIds.length
      ? await supabase
          .from("users")
          .select("id, full_name")
          .in("id", commentAuthorIds)
      : { data: [], error: null };
  if (commentAuthorsError) {
    throw new Error("No fue posible cargar los autores de los comentarios.");
  }
  const commentAuthorNames = new Map(
    (commentAuthors ?? []).map((author) => [author.id, author.full_name]),
  );
  const documents = await Promise.all(
    (documentsResult.data ?? []).map(async (document) => {
      const { data } = await admin.storage
        .from("candidate-documents")
        .createSignedUrl(document.file_url, 600);
      return { ...document, signedUrl: data?.signedUrl ?? null };
    }),
  );
  const currentStatus = candidateStatusPresentation[candidate.current_status];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/supervisor/candidates">
          <ArrowLeft className="size-4" />
          Volver a candidatos
        </Link>
      </Button>
      <PageHeader
        eyebrow="Detalle del candidato"
        title={candidate.full_name}
        description={`DNI ${candidate.dni} · ${candidate.fleet_name}`}
        actions={
          <>
            <StatusBadge status={currentStatus.tone}>
              {currentStatus.label}
            </StatusBadge>
            <CreateRequestDialog
              candidates={[candidate]}
              fixedCandidate={candidate}
              cities={citiesResult.data ?? []}
              fleets={requestFleets}
            />
          </>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CandidateInfoCard icon={Phone} label="Teléfono" value={candidate.phone} />
        <CandidateInfoCard icon={Mail} label="Correo" value={candidate.email ?? "No registrado"} />
        <CandidateInfoCard
          icon={MapPin}
          label="Asignación"
          value={`${candidate.city_name} · ${candidate.fleet_name}`}
        />
        <CandidateInfoCard
          icon={Truck}
          label="Vehículo"
          value={`${candidate.vehicle_plate} · Lic. ${candidate.license_number}`}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Línea del proceso</CardTitle>
            <CardDescription>Historial cronológico de estados del candidato.</CardDescription>
          </CardHeader>
          <CardContent>
            <CandidateProcessTimeline
              history={(historyResult.data ?? []) as CandidateHistoryItem[]}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Documentos</CardTitle>
            <CardDescription>Archivos enviados y estado de revisión.</CardDescription>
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
                <div
                  key={type.value}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-3"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="size-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium">{type.label}</p>
                      {document?.rejection_reason && (
                        <p className="text-xs text-destructive">
                          {document.rejection_reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={status?.tone ?? "neutral"}>
                      {status?.label ?? "Sin cargar"}
                    </StatusBadge>
                    {document?.signedUrl && (
                      <DocumentPreviewDialog
                        url={document.signedUrl}
                        title={type.label}
                        compact
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Solicitudes del candidato</CardTitle>
          <CardDescription>
            Solicitudes internas creadas para este perfil.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {requests.filter((request) => request.candidate_id === candidate.id).length ? (
            requests
              .filter((request) => request.candidate_id === candidate.id)
              .map((request) => (
                <div
                  key={request.id}
                  className="flex flex-col gap-2 rounded-lg border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {getInternalRequestTypeLabel(request.request_type)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {request.description}
                    </p>
                    {request.admin_response && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Respuesta: {request.admin_response}
                      </p>
                    )}
                  </div>
                  <StatusBadge
                    status={
                      internalRequestStatusPresentation[request.current_status].tone
                    }
                  >
                    {internalRequestStatusPresentation[request.current_status].label}
                  </StatusBadge>
                </div>
              ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No hay solicitudes para este candidato.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comentarios internos</CardTitle>
          <CardDescription>
            Añade contexto para el seguimiento del candidato por RR. HH.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CandidateComments
            candidateId={candidate.id}
            canComment
            comments={(commentsResult.data ?? []).map((comment) => ({
              id: comment.id,
              comment: comment.comment,
              created_at: comment.created_at,
              author_name:
                commentAuthorNames.get(comment.author_id) ?? "Supervisor",
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
