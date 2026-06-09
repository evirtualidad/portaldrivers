import { createClient } from "npm:@supabase/supabase-js@2";

type Notification = {
  attempts: number;
  id: string;
  notification_type: "status_changed" | "document_observation";
  payload: Record<string, unknown>;
  recipient_email: string;
  subject: string;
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

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function buildEmail(notification: Notification, appUrl: string) {
  const name = escapeHtml(notification.payload.candidate_name || "Candidato");
  const comment = notification.payload.comment
    ? `<div style="margin:24px 0;padding:16px;border:1px solid #e5e7eb;border-radius:10px;background:#f8fafc">
        <strong>Detalle del equipo:</strong>
        <p style="margin:8px 0 0">${escapeHtml(notification.payload.comment)}</p>
      </div>`
    : "";

  const update =
    notification.notification_type === "document_observation"
      ? `Se agregó una observación a tu documento: <strong>${escapeHtml(
          documentLabels[String(notification.payload.document_type)] ||
            notification.payload.document_type,
        )}</strong>.`
      : `Tu solicitud cambió al estado <strong>${escapeHtml(
          statusLabels[String(notification.payload.new_status)] ||
            notification.payload.new_status,
        )}</strong>.`;

  return `<!doctype html>
  <html lang="es">
    <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a">
      <div style="max-width:600px;margin:0 auto;padding:32px 16px">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px">
          <p style="margin:0 0 16px;color:#64748b;font-size:13px">Driver Recruitment CRM</p>
          <h1 style="margin:0 0 16px;font-size:24px">Hola, ${name}</h1>
          <p style="margin:0;line-height:1.6">${update}</p>
          ${comment}
          <a href="${escapeHtml(appUrl)}/candidate/dashboard"
             style="display:inline-block;margin-top:24px;padding:12px 18px;border-radius:8px;background:#e5484d;color:#ffffff;text-decoration:none;font-weight:600">
            Ver mi solicitud
          </a>
          <p style="margin:28px 0 0;color:#64748b;font-size:12px;line-height:1.5">
            Este es un mensaje automático. No compartas tus credenciales ni documentos por correo.
          </p>
        </div>
      </div>
    </body>
  </html>`;
}

Deno.serve(async (request: Request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("NOTIFICATION_FROM_EMAIL");
  const appUrl = (Deno.env.get("APP_URL") || "").replace(/\/+$/, "");

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !fromEmail || !appUrl) {
    return Response.json({ error: "Missing function secrets" }, { status: 500 });
  }

  if (request.headers.get("authorization") !== `Bearer ${serviceRoleKey}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.rpc(
    "claim_candidate_email_notifications",
    { batch_size: 10 },
  );

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  const notifications = (data ?? []) as Notification[];
  let sent = 0;
  let failed = 0;

  for (const notification of notifications) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `candidate-notification-${notification.id}`,
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [notification.recipient_email],
          subject: notification.subject,
          html: buildEmail(notification, appUrl),
        }),
      });
      const result = await response.json();

      if (!response.ok || typeof result.id !== "string") {
        throw new Error(
          typeof result.message === "string"
            ? result.message
            : `Email provider returned ${response.status}`,
        );
      }

      const { error: updateError } = await supabase
        .from("candidate_email_notifications")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          provider_message_id: result.id,
          claimed_at: null,
        })
        .eq("id", notification.id);
      if (updateError) throw updateError;
      sent += 1;
    } catch (sendError) {
      const terminal = notification.attempts >= 5;
      const retryMinutes = Math.min(60, 2 ** notification.attempts);
      await supabase
        .from("candidate_email_notifications")
        .update({
          status: terminal ? "failed" : "pending",
          available_at: new Date(Date.now() + retryMinutes * 60_000).toISOString(),
          claimed_at: null,
          last_error:
            sendError instanceof Error
              ? sendError.message.slice(0, 500)
              : "Unknown email error",
        })
        .eq("id", notification.id);
      failed += 1;
    }
  }

  return Response.json({ claimed: notifications.length, sent, failed });
});
