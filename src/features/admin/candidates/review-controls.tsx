"use client";

import {
  Ban,
  CheckCircle2,
  CircleCheckBig,
  Eye,
  FileCheck2,
  FileX2,
  RotateCcw,
  UserCheck,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminActionState } from "@/features/admin/action-state";
import {
  reviewCandidateDocumentAction,
  transitionCandidateStatusAction,
} from "@/features/admin/candidates/actions";
import { ActionDialog } from "@/features/admin/components/action-dialog";
import { FieldError } from "@/features/admin/components/action-feedback";
import type { Enums } from "@/types/database";

type CandidateStatus = Enums<"candidate_status">;

export function DocumentReviewControls({
  candidateId,
  documentId,
  documentLabel,
  currentStatus,
}: {
  candidateId: string;
  documentId: string;
  documentLabel: string;
  currentStatus: Enums<"document_status">;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {currentStatus !== "approved" && (
        <DocumentReviewDialog
          candidateId={candidateId}
          documentId={documentId}
          documentLabel={documentLabel}
          status="approved"
        />
      )}
      {currentStatus !== "rejected" && (
        <DocumentReviewDialog
          candidateId={candidateId}
          documentId={documentId}
          documentLabel={documentLabel}
          status="rejected"
        />
      )}
    </div>
  );
}

function DocumentReviewDialog({
  candidateId,
  documentId,
  documentLabel,
  status,
}: {
  candidateId: string;
  documentId: string;
  documentLabel: string;
  status: "approved" | "rejected";
}) {
  const isApproval = status === "approved";
  const Icon = isApproval ? FileCheck2 : FileX2;

  return (
    <ActionDialog
      trigger={
        <Button
          variant={isApproval ? "outline" : "destructive"}
          size="sm"
        >
          <Icon className="size-4" />
          {isApproval ? "Aprobar" : "Rechazar"}
        </Button>
      }
      title={`${isApproval ? "Aprobar" : "Rechazar"} ${documentLabel}`}
      description={
        isApproval
          ? "Confirma que el archivo es legible, vigente y corresponde al candidato."
          : "El candidato verá el motivo y podrá cargar una corrección."
      }
      action={reviewCandidateDocumentAction}
      submitLabel={isApproval ? "Aprobar documento" : "Rechazar documento"}
      submitVariant={isApproval ? "default" : "destructive"}
    >
      {(state) => (
        <>
          <input type="hidden" name="document_id" value={documentId} />
          <input type="hidden" name="candidate_id" value={candidateId} />
          <input type="hidden" name="status" value={status} />
          <ReviewCommentField
            state={state}
            required={!isApproval}
            label={isApproval ? "Nota interna (opcional)" : "Motivo del rechazo"}
          />
        </>
      )}
    </ActionDialog>
  );
}

export function CandidateDecisionControls({
  candidateId,
  currentStatus,
  allDocumentsApproved,
}: {
  candidateId: string;
  currentStatus: CandidateStatus;
  allDocumentsApproved: boolean;
}) {
  const decisions = getAvailableDecisions(currentStatus);

  return (
    <div className="space-y-3">
      {!allDocumentsApproved &&
        (currentStatus === "en_revision" || currentStatus === "observado") && (
          <p className="text-sm text-muted-foreground">
            La aprobación se habilita cuando los tres documentos requeridos
            estén aprobados.
          </p>
        )}
      <div className="flex flex-wrap gap-2">
        {decisions.map((decision) => (
          <CandidateDecisionDialog
            key={decision.status}
            candidateId={candidateId}
            decision={decision}
            disabled={
              decision.status === "aprobado" && !allDocumentsApproved
            }
          />
        ))}
      </div>
    </div>
  );
}

type Decision = {
  status: Exclude<
    CandidateStatus,
    "nuevo" | "perfil_incompleto" | "documentos_enviados"
  >;
  label: string;
  title: string;
  description: string;
  submitLabel: string;
  variant: "default" | "outline" | "destructive";
  icon: typeof CheckCircle2;
};

const decisionDefinitions: Record<Decision["status"], Decision> = {
  en_revision: {
    status: "en_revision",
    label: "Reabrir revisión",
    title: "Enviar a revisión",
    description: "El expediente volverá a la etapa de revisión de RR. HH.",
    submitLabel: "Enviar a revisión",
    variant: "outline",
    icon: RotateCcw,
  },
  observado: {
    status: "observado",
    label: "Observar",
    title: "Marcar con observaciones",
    description: "Registra los ajustes que necesita el candidato.",
    submitLabel: "Guardar observación",
    variant: "outline",
    icon: Eye,
  },
  aprobado: {
    status: "aprobado",
    label: "Aprobar",
    title: "Aprobar candidato",
    description: "Confirma que el expediente cumple los requisitos de contratación.",
    submitLabel: "Aprobar candidato",
    variant: "default",
    icon: CircleCheckBig,
  },
  rechazado: {
    status: "rechazado",
    label: "Rechazar",
    title: "Rechazar candidato",
    description: "Esta decisión quedará registrada en la línea del proceso.",
    submitLabel: "Rechazar candidato",
    variant: "destructive",
    icon: XCircle,
  },
  bloqueado: {
    status: "bloqueado",
    label: "Bloquear",
    title: "Bloquear candidato",
    description: "El candidato quedará impedido de continuar el proceso.",
    submitLabel: "Bloquear candidato",
    variant: "destructive",
    icon: Ban,
  },
  activado: {
    status: "activado",
    label: "Activar",
    title: "Activar candidato",
    description: "Confirma su incorporación después de la aprobación de RR. HH.",
    submitLabel: "Activar candidato",
    variant: "default",
    icon: UserCheck,
  },
};

function getAvailableDecisions(status: CandidateStatus): Decision[] {
  if (status === "aprobado") {
    return [
      decisionDefinitions.activado,
      decisionDefinitions.rechazado,
      decisionDefinitions.bloqueado,
    ];
  }
  if (status === "activado") return [decisionDefinitions.bloqueado];
  if (status === "bloqueado" || status === "rechazado") {
    return [decisionDefinitions.en_revision];
  }
  if (status === "en_revision" || status === "observado") {
    return [
      decisionDefinitions.aprobado,
      decisionDefinitions.observado,
      decisionDefinitions.rechazado,
      decisionDefinitions.bloqueado,
    ].filter((decision) => decision.status !== status);
  }
  if (status === "documentos_enviados") {
    return [
      decisionDefinitions.en_revision,
      decisionDefinitions.observado,
      decisionDefinitions.rechazado,
      decisionDefinitions.bloqueado,
    ];
  }
  return [
    decisionDefinitions.observado,
    decisionDefinitions.rechazado,
    decisionDefinitions.bloqueado,
  ];
}

function CandidateDecisionDialog({
  candidateId,
  decision,
  disabled,
}: {
  candidateId: string;
  decision: Decision;
  disabled: boolean;
}) {
  const Icon = decision.icon;

  return (
    <ActionDialog
      trigger={
        <Button variant={decision.variant} disabled={disabled}>
          <Icon className="size-4" />
          {decision.label}
        </Button>
      }
      title={decision.title}
      description={decision.description}
      action={transitionCandidateStatusAction}
      submitLabel={decision.submitLabel}
      submitVariant={decision.variant}
    >
      {(state) => (
        <>
          <input type="hidden" name="candidate_id" value={candidateId} />
          <input type="hidden" name="status" value={decision.status} />
          {decision.status === "observado" && (
            <div className="space-y-2">
              <Label htmlFor="attention-area">Área que debe corregir</Label>
              <Select name="attention_area" defaultValue="profile" required>
                <SelectTrigger id="attention-area">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="profile">
                    Información del perfil
                  </SelectItem>
                  <SelectItem value="documents">
                    Gestión de documentos
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldError state={state} name="attention_area" />
            </div>
          )}
          {!["aprobado", "activado"].includes(decision.status) && (
            <ReviewCommentField
              state={state}
              required
              label="Justificación de la decisión"
            />
          )}
        </>
      )}
    </ActionDialog>
  );
}

function ReviewCommentField({
  state,
  label,
  required,
}: {
  state: AdminActionState;
  label: string;
  required: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={`review-comment-${label}`}>{label}</Label>
      <Textarea
        id={`review-comment-${label}`}
        name="comment"
        minLength={required ? 3 : undefined}
        maxLength={1000}
        required={required}
        placeholder="Escribe una nota clara para el expediente..."
      />
      <FieldError state={state} name="comment" />
    </div>
  );
}
