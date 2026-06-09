export const vehicleTypes = [
  { value: "motorcycle", label: "Motocicleta" },
  { value: "car", label: "Automóvil" },
  { value: "van", label: "Panel o van" },
] as const;

export const candidateDocumentTypes = [
  {
    value: "profile_photo",
    label: "Foto de perfil",
    description: "Fotografía reciente, frontal y con el rostro visible.",
  },
  {
    value: "dni",
    label: "Foto de identidad",
    description: "Imagen clara y completa de tu documento de identidad.",
  },
  {
    value: "driver_license",
    label: "Licencia de conducir",
    description: "Imagen legible y vigente de tu licencia.",
  },
] as const;

export type CandidateDocumentType =
  (typeof candidateDocumentTypes)[number]["value"];
