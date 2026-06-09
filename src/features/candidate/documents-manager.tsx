"use client";

import {
  CheckCircle2,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  Upload,
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { DocumentPreviewDialog } from "@/components/data-display/document-preview-dialog";
import { StatusBadge } from "@/components/data-display/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CandidateActionFeedback } from "@/features/candidate/action-feedback";
import { initialCandidateActionState } from "@/features/candidate/action-state";
import {
  candidateDocumentTypes,
  type CandidateDocumentType,
} from "@/features/candidate/constants";
import { uploadCandidateDocumentAction } from "@/features/candidate/document-actions";
import { documentStatusPresentation } from "@/features/candidate/presentation";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database";

export type CandidateDocumentView = {
  document_type: string;
  status: Enums<"document_status">;
  rejection_reason: string | null;
  updated_at: string;
  signedUrl: string | null;
};

export function CandidateDocumentsManager({
  documents,
  locked,
  correctionOnly = false,
}: {
  documents: CandidateDocumentView[];
  locked: boolean;
  correctionOnly?: boolean;
}) {
  const byType = new Map(
    documents.map((document) => [document.document_type, document]),
  );
  const orderedTypes = [...candidateDocumentTypes].sort((left, right) => {
    const leftRejected = byType.get(left.value)?.status === "rejected";
    const rightRejected = byType.get(right.value)?.status === "rejected";
    return Number(rightRejected) - Number(leftRejected);
  });

  return (
    <div className="space-y-4">
      {orderedTypes.map((type, index) => (
        <motion.div
          key={type.value}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: index * 0.07,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <DocumentCard
            step={candidateDocumentTypes.findIndex((item) => item.value === type.value) + 1}
            type={type}
            document={byType.get(type.value)}
            locked={
              locked ||
              byType.get(type.value)?.status === "approved" ||
              (correctionOnly &&
                byType.get(type.value)?.status !== "rejected")
            }
          />
        </motion.div>
      ))}
    </div>
  );
}

function DocumentCard({
  step,
  type,
  document,
  locked,
}: {
  step: number;
  type: {
    value: CandidateDocumentType;
    label: string;
    description: string;
  };
  document?: CandidateDocumentView;
  locked: boolean;
}) {
  const [state, formAction] = useActionState(
    uploadCandidateDocumentAction,
    initialCandidateActionState,
  );
  const status = document ? documentStatusPresentation[document.status] : null;
  const isProfilePhoto = type.value === "profile_photo";
  const needsCorrection = document?.status === "rejected";

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-[24px] bg-card candidate-surface",
        needsCorrection
          ? "border-destructive/40 bg-destructive/[0.03]"
          : "border-border/80",
      )}
    >
      <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-4">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-full border font-semibold ${
              document
                ? "border-primary/30 bg-primary/10 text-primary"
                : "bg-background text-muted-foreground"
            }`}
          >
            {document?.status === "approved" ? (
              <CheckCircle2 className="size-5" />
            ) : (
              step
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Paso {step} de {candidateDocumentTypes.length}
            </p>
            <CardTitle className="mt-2 text-lg">{type.label}</CardTitle>
            <CardDescription className="mt-2 leading-6">
              {type.description}
            </CardDescription>
          </div>
        </div>
        <div className="pl-[60px] sm:pl-0">
          {status ? (
            <StatusBadge status={status.tone}>{status.label}</StatusBadge>
          ) : (
            <StatusBadge status="neutral">Aún no cargado</StatusBadge>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(260px,0.7fr)] sm:pl-20">
        <div className="space-y-4">
          {document?.rejection_reason && (
            <div className="rounded-xl border border-destructive/25 bg-destructive/10 p-4">
              <p className="text-sm font-medium text-destructive">
                Necesitamos que cambies este archivo
              </p>
              <p className="mt-1 text-sm leading-6 text-foreground/80">
                {document.rejection_reason}
              </p>
            </div>
          )}
          {isProfilePhoto && <ProfilePhotoGuide />}
          {document?.signedUrl && (
            <DocumentPreviewDialog url={document.signedUrl} title={type.label} />
          )}
        </div>

        {locked ? (
          <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border bg-background/70 p-5 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <LockKeyhole className="size-4" />
            </span>
            <p className="mt-3 text-sm font-semibold">Archivo protegido</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Solo podrá reemplazarse si RR. HH. solicita una corrección.
            </p>
          </div>
        ) : (
          <form
            action={formAction}
            className="space-y-3 rounded-2xl border bg-background/70 p-4"
          >
            <input type="hidden" name="document_type" value={type.value} />
            <CandidateActionFeedback state={state} />
            <div className="space-y-2">
              <Label htmlFor={`file-${type.value}`}>
                {document
                  ? "Selecciona una nueva imagen"
                  : "Selecciona una imagen"}
              </Label>
              <Input
                id={`file-${type.value}`}
                name="file"
                type="file"
                accept={
                  isProfilePhoto
                    ? ".jpg,.jpeg,.png,image/jpeg,image/png"
                    : ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                }
                required
              />
              <p className="text-xs leading-5 text-muted-foreground">
                {isProfilePhoto ? "JPG o PNG." : "PDF, JPG o PNG."} El archivo
                puede pesar hasta 5 MB.
              </p>
            </div>
            <DocumentSubmit locked={false} hasDocument={Boolean(document)} />
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function ProfilePhotoGuide() {
  return (
    <div className="rounded-2xl border bg-background/70 p-4">
      <p className="text-xs font-medium">Ejemplo recomendado</p>
      <div className="mt-3 flex items-center gap-4">
        <div className="flex aspect-[4/5] w-20 shrink-0 items-center justify-center rounded-lg border border-dashed bg-secondary">
          <UserRound className="size-10 text-muted-foreground" />
        </div>
        <ul className="space-y-1.5 text-xs text-muted-foreground">
          {["Rostro de frente", "Buena iluminación", "Fondo limpio", "Sin filtros"].map(
            (item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-success" />
                {item}
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}

function DocumentSubmit({
  locked,
  hasDocument,
}: {
  locked: boolean;
  hasDocument: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button className="w-full" disabled={pending || locked}>
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : hasDocument ? (
        <RefreshCw className="size-4" />
      ) : (
        <Upload className="size-4" />
      )}
      {pending
        ? "Cargando..."
        : hasDocument
          ? "Actualizar archivo"
          : "Cargar este documento"}
    </Button>
  );
}
