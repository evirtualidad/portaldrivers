import { z } from "zod";

export const documentReviewSchema = z.object({
  document_id: z.string().uuid("Documento inválido."),
  candidate_id: z.string().uuid("Candidato inválido."),
  status: z.enum(["approved", "rejected"]),
  comment: z
    .string()
    .trim()
    .max(1000, "El comentario no puede superar 1000 caracteres.")
    .optional()
    .transform((value) => value || null),
});

export const candidateDecisionSchema = z
  .object({
    candidate_id: z.string().uuid("Candidato inválido."),
    status: z.enum([
      "en_revision",
      "observado",
      "aprobado",
      "rechazado",
      "bloqueado",
      "activado",
    ]),
    attention_area: z
      .enum(["profile", "documents"])
      .optional()
      .transform((value) => value ?? null),
    comment: z.preprocess(
      (value) => value ?? "",
      z
        .string()
        .trim()
        .max(1000, "El comentario no puede superar 1000 caracteres."),
    ),
  })
  .superRefine((data, context) => {
    if (data.status === "observado" && !data.attention_area) {
      context.addIssue({
        code: "custom",
        path: ["attention_area"],
        message: "Selecciona el área que debe corregir el candidato.",
      });
    }
    if (
      !["aprobado", "activado"].includes(data.status) &&
      data.comment.length < 3
    ) {
      context.addIssue({
        code: "custom",
        path: ["comment"],
        message: "Explica la decisión en al menos 3 caracteres.",
      });
    }
  });
