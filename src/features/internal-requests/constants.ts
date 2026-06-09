import type { Enums } from "@/types/database";

export const internalRequestTypes: {
  value: Enums<"internal_request_type">;
  label: string;
  description: string;
}[] = [
  {
    value: "city_change",
    label: "Cambio de ciudad",
    description: "Mover al candidato a una flota de otra ciudad.",
  },
  {
    value: "fleet_change",
    label: "Cambio de flota",
    description: "Solicitar una nueva flota respetando la regla de 30 días.",
  },
  {
    value: "unblock",
    label: "Desbloqueo",
    description: "Solicitar que un candidato bloqueado vuelva a revisión.",
  },
  {
    value: "special_review",
    label: "Revisión especial",
    description: "Solicitar una evaluación administrativa excepcional.",
  },
];

export const internalRequestStatusPresentation: Record<
  Enums<"internal_request_status">,
  {
    label: string;
    tone: "neutral" | "info" | "pending" | "success" | "danger";
  }
> = {
  pending: { label: "Pendiente", tone: "pending" },
  in_review: { label: "En revisión", tone: "info" },
  approved: { label: "Aprobada", tone: "success" },
  rejected: { label: "Rechazada", tone: "danger" },
  cancelled: { label: "Cancelada", tone: "neutral" },
};

export function getInternalRequestTypeLabel(
  type: Enums<"internal_request_type">,
) {
  return internalRequestTypes.find((item) => item.value === type)?.label ?? type;
}
