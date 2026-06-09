import { z } from "zod";

const optionalPhone = z
  .string()
  .trim()
  .max(30, "El teléfono no puede superar 30 caracteres.")
  .optional()
  .transform((value) => value || null);

export const citySchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(80, "El nombre no puede superar 80 caracteres."),
  status: z.enum(["active", "inactive"]),
});

export const fleetSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(100, "El nombre no puede superar 100 caracteres."),
  city_ids: z
    .array(z.string().uuid())
    .min(1, "Selecciona al menos una ciudad."),
  supervisor_id: z
    .union([z.string().uuid(), z.literal("unassigned")])
    .transform((value) => (value === "unassigned" ? null : value)),
  status: z.enum(["active", "inactive"]),
});

export const supervisorCreateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  email: z.string().trim().email("Ingresa un correo válido.").toLowerCase(),
  phone: optionalPhone,
  password: z
    .string()
    .min(8, "La contraseña temporal debe tener al menos 8 caracteres.")
    .max(72, "La contraseña no puede superar 72 caracteres."),
  status: z.enum(["active", "inactive", "blocked"]),
});

export const supervisorUpdateSchema = z.object({
  id: z.string().uuid(),
  full_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  phone: optionalPhone,
  status: z.enum(["active", "inactive", "blocked"]),
});

export const idSchema = z.object({
  id: z.string().uuid(),
});
