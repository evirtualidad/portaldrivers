import type { Enums } from "@/types/database";

export const candidateStatusPresentation: Record<
  Enums<"candidate_status">,
  { label: string; tone: "neutral" | "info" | "pending" | "success" | "danger" | "blocked" }
> = {
  nuevo: { label: "Nuevo", tone: "info" },
  perfil_incompleto: { label: "Perfil incompleto", tone: "pending" },
  documentos_enviados: { label: "Documentos enviados", tone: "info" },
  en_revision: { label: "En revisión", tone: "pending" },
  observado: { label: "Con observaciones", tone: "pending" },
  aprobado: { label: "Aprobado", tone: "success" },
  rechazado: { label: "Rechazado", tone: "danger" },
  bloqueado: { label: "Bloqueado", tone: "blocked" },
  activado: { label: "Activado", tone: "success" },
};

export const documentStatusPresentation: Record<
  Enums<"document_status">,
  { label: string; tone: "pending" | "success" | "danger" }
> = {
  pending: { label: "Pendiente de revisión", tone: "pending" },
  approved: { label: "Aprobado", tone: "success" },
  rejected: { label: "Rechazado", tone: "danger" },
};

export const candidateProfileLockedStatuses: Enums<"candidate_status">[] = [
  "aprobado",
  "rechazado",
  "bloqueado",
  "activado",
];
