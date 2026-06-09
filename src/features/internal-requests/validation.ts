import { z } from "zod";

export const createInternalRequestSchema = z
  .object({
    candidate_id: z.string().uuid("Selecciona un candidato válido."),
    request_type: z.enum([
      "city_change",
      "fleet_change",
      "unblock",
      "special_review",
    ]),
    description: z
      .string()
      .trim()
      .min(10, "Explica el motivo en al menos 10 caracteres.")
      .max(1000, "La descripción no puede superar 1000 caracteres."),
    target_city_id: z.string().optional().transform((value) => value || null),
    target_fleet_id: z.string().optional().transform((value) => value || null),
  })
  .superRefine((data, context) => {
    if (data.request_type === "city_change") {
      if (!data.target_city_id || !z.string().uuid().safeParse(data.target_city_id).success) {
        context.addIssue({
          code: "custom",
          path: ["target_city_id"],
          message: "Selecciona una ciudad destino.",
        });
      }
      if (!data.target_fleet_id || !z.string().uuid().safeParse(data.target_fleet_id).success) {
        context.addIssue({
          code: "custom",
          path: ["target_fleet_id"],
          message: "Selecciona una flota de destino.",
        });
      }
    }

    if (
      data.request_type === "fleet_change" &&
      (!data.target_fleet_id ||
        !z.string().uuid().safeParse(data.target_fleet_id).success)
    ) {
      context.addIssue({
        code: "custom",
        path: ["target_fleet_id"],
        message: "Selecciona una flota de destino.",
      });
    }
  });

export const resolveInternalRequestSchema = z.object({
  id: z.string().uuid("Solicitud inválida."),
  status: z.enum(["in_review", "approved", "rejected"]),
  response: z
    .string()
    .trim()
    .max(1000, "La respuesta no puede superar 1000 caracteres.")
    .optional()
    .transform((value) => value || null),
});
