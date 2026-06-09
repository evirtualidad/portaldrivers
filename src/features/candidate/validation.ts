import { z } from "zod";

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(2, `${label} debe tener al menos 2 caracteres.`)
    .max(max, `${label} no puede superar ${max} caracteres.`);

export const candidateRegistrationSchema = z.object({
  full_name: requiredText("El nombre", 120),
  phone: z
    .string()
    .trim()
    .min(8, "Ingresa un teléfono válido.")
    .max(30, "El teléfono no puede superar 30 caracteres."),
  dni: requiredText("El DNI", 30),
  city_id: z.string().uuid("Selecciona una ciudad válida."),
  fleet_id: z.string().uuid("Selecciona una flota válida."),
  license_number: requiredText("La licencia", 40),
  vehicle_plate: requiredText("La placa", 20),
  vehicle_type: z.enum(["motorcycle", "car", "van"]),
});

export const candidateProfileSchema = z.object({
  full_name: requiredText("El nombre", 120),
  phone: z
    .string()
    .trim()
    .min(8, "Ingresa un teléfono válido.")
    .max(30, "El teléfono no puede superar 30 caracteres."),
  dni: requiredText("El DNI", 30),
  license_number: requiredText("La licencia", 40),
  vehicle_plate: requiredText("La placa", 20),
  vehicle_type: z.enum(["motorcycle", "car", "van"]),
});

export const documentUploadSchema = z.object({
  document_type: z.enum(["profile_photo", "dni", "driver_license"]),
});
