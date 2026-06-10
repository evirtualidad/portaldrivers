import type { Database, Json } from "@/types/database";

type Notification =
  Database["public"]["Tables"]["candidate_email_notifications"]["Row"];

type EmailContent = {
  accent: string;
  actionLabel: string;
  actionPath: string;
  eyebrow: string;
  heading: string;
  message: string;
};

const statusLabels: Record<string, string> = {
  nuevo: "Nuevo",
  perfil_incompleto: "Perfil incompleto",
  documentos_enviados: "Documentos enviados",
  en_revision: "En revisión",
  observado: "Con observaciones",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
  bloqueado: "Bloqueado",
  activado: "Activado",
};

const documentLabels: Record<string, string> = {
  profile_photo: "Foto de perfil",
  dni: "Foto de identidad",
  driver_license: "Licencia de conducir",
};

const statusContent: Record<string, Omit<EmailContent, "message">> = {
  nuevo: {
    eyebrow: "Solicitud recibida",
    heading: "Tu proceso ha comenzado",
    actionLabel: "Continuar mi solicitud",
    actionPath: "/candidate/dashboard",
    accent: "#5b43c7",
  },
  perfil_incompleto: {
    eyebrow: "Acción requerida",
    heading: "Completa la información de tu perfil",
    actionLabel: "Completar mi perfil",
    actionPath: "/candidate/profile",
    accent: "#d97706",
  },
  documentos_enviados: {
    eyebrow: "Documentos recibidos",
    heading: "Tu expediente está listo para revisión",
    actionLabel: "Ver mis documentos",
    actionPath: "/candidate/documents",
    accent: "#5b43c7",
  },
  en_revision: {
    eyebrow: "Proceso actualizado",
    heading: "El equipo está revisando tu solicitud",
    actionLabel: "Ver mi proceso",
    actionPath: "/candidate/dashboard",
    accent: "#5b43c7",
  },
  observado: {
    eyebrow: "Acción requerida",
    heading: "Necesitamos que realices una corrección",
    actionLabel: "Revisar la observación",
    actionPath: "/candidate/dashboard",
    accent: "#d97706",
  },
  aprobado: {
    eyebrow: "Buenas noticias",
    heading: "Tu solicitud fue aprobada",
    actionLabel: "Ver el resultado",
    actionPath: "/candidate/dashboard",
    accent: "#14966f",
  },
  rechazado: {
    eyebrow: "Resultado del proceso",
    heading: "Tenemos una actualización sobre tu solicitud",
    actionLabel: "Consultar mi proceso",
    actionPath: "/candidate/dashboard",
    accent: "#dc2626",
  },
  bloqueado: {
    eyebrow: "Actualización importante",
    heading: "Tu solicitud está temporalmente bloqueada",
    actionLabel: "Consultar el detalle",
    actionPath: "/candidate/dashboard",
    accent: "#dc2626",
  },
  activado: {
    eyebrow: "Proceso completado",
    heading: "Tu perfil fue activado",
    actionLabel: "Ver mi resultado",
    actionPath: "/candidate/dashboard",
    accent: "#14966f",
  },
};

function payloadObject(payload: Json) {
  return payload && typeof payload === "object" && !Array.isArray(payload)
    ? payload
    : {};
}

function payloadText(payload: Json, key: string) {
  const value = payloadObject(payload)[key];
  return typeof value === "string" ? value : "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function cleanComment(value: string) {
  return value.replace(/^\[(perfil|documentos)\]\s*/i, "").trim();
}

function getEmailContent(notification: Notification): EmailContent {
  const documentType = payloadText(notification.payload, "document_type");
  const documentLabel = documentLabels[documentType] ?? "Documento";

  if (notification.notification_type === "document_observation") {
    return {
      eyebrow: "Documento con observaciones",
      heading: `Necesitamos una nueva versión de: ${documentLabel}`,
      message:
        "Revisa la indicación del equipo y vuelve a cargar únicamente el archivo solicitado.",
      actionLabel: "Corregir mi documento",
      actionPath: "/candidate/documents",
      accent: "#d97706",
    };
  }

  if (notification.notification_type === "document_resubmitted") {
    return {
      eyebrow: "Actualización recibida",
      heading: `Recibimos la nueva versión de: ${documentLabel}`,
      message:
        "El archivo volvió a la bandeja de revisión. Te avisaremos cuando el equipo tome una decisión.",
      actionLabel: "Ver mis documentos",
      actionPath: "/candidate/documents",
      accent: "#5b43c7",
    };
  }

  const status = payloadText(notification.payload, "new_status");
  const base = statusContent[status] ?? {
    eyebrow: "Proceso actualizado",
    heading: "Tu solicitud tiene una actualización",
    actionLabel: "Ver mi solicitud",
    actionPath: "/candidate/dashboard",
    accent: "#5b43c7",
  };
  const rawComment = payloadText(notification.payload, "comment");
  const comment = cleanComment(rawComment);
  const actionPath =
    status === "observado" &&
    rawComment.toLocaleLowerCase("es").startsWith("[perfil]")
      ? "/candidate/profile"
      : base.actionPath;

  return {
    ...base,
    actionPath,
    message:
      comment ||
      `Tu solicitud cambió al estado ${statusLabels[status] ?? status}.`,
  };
}

export function buildCandidateEmail(
  notification: Notification,
  appUrl: string,
) {
  const candidateName =
    payloadText(notification.payload, "candidate_name") || "Candidato";
  const content = getEmailContent(notification);
  const detail = cleanComment(payloadText(notification.payload, "comment"));
  const actionUrl = `${appUrl}${content.actionPath}`;
  const detailBlock =
    detail && detail !== content.message
      ? `<div style="margin:24px 0;padding:16px;border:1px solid #e5e7eb;border-radius:14px;background:#f8fafc">
          <strong style="display:block;margin-bottom:8px">Indicación del equipo</strong>
          <p style="margin:0;line-height:1.6">${escapeHtml(detail)}</p>
        </div>`
      : "";

  const text = [
    `Hola, ${candidateName}.`,
    content.heading,
    content.message,
    detail && detail !== content.message ? `Indicación: ${detail}` : "",
    `Consulta tu proceso: ${actionUrl}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const html = `<!doctype html>
  <html lang="es">
    <body style="margin:0;background:#f5f6f8;font-family:Arial,sans-serif;color:#17171c">
      <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(content.message)}</div>
      <div style="max-width:620px;margin:0 auto;padding:36px 16px">
        <div style="margin-bottom:18px;font-size:16px;font-weight:700">Driver CRM</div>
        <div style="overflow:hidden;background:#ffffff;border:1px solid #e4e5eb;border-radius:22px">
          <div style="height:6px;background:${content.accent}"></div>
          <div style="padding:32px">
            <p style="margin:0 0 12px;color:${content.accent};font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${escapeHtml(content.eyebrow)}</p>
            <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">Hola, ${escapeHtml(candidateName)}</h1>
            <h2 style="margin:0 0 14px;font-size:20px;line-height:1.35">${escapeHtml(content.heading)}</h2>
            <p style="margin:0;color:#5f606b;line-height:1.7">${escapeHtml(content.message)}</p>
            ${detailBlock}
            <a href="${escapeHtml(actionUrl)}" style="display:inline-block;margin-top:26px;padding:13px 20px;border-radius:10px;background:${content.accent};color:#ffffff;text-decoration:none;font-weight:700">${escapeHtml(content.actionLabel)}</a>
          </div>
        </div>
        <p style="margin:18px 6px 0;color:#71717d;font-size:12px;line-height:1.6">
          Este mensaje fue generado automáticamente. No envíes credenciales ni documentos respondiendo este correo.
        </p>
      </div>
    </body>
  </html>`;

  return { html, text };
}
