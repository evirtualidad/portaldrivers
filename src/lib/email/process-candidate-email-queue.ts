import "server-only";

import nodemailer from "nodemailer";

import { getGmailEnv, getSiteUrl } from "@/config/env";
import { buildCandidateEmail } from "@/lib/email/candidate-email-template";
import { createAdminClient } from "@/supabase/admin";

type ProcessResult = {
  claimed: number;
  configured: boolean;
  failed: number;
  sent: number;
};

export async function processCandidateEmailQueue(
  batchSize = 3,
): Promise<ProcessResult> {
  const config = getGmailEnv();
  if (!config) {
    return { claimed: 0, configured: false, failed: 0, sent: 0 };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc(
    "claim_candidate_email_notifications",
    { batch_size: batchSize },
  );

  if (error) {
    console.error("Could not claim candidate email notifications", error.message);
    return { claimed: 0, configured: true, failed: 0, sent: 0 };
  }

  const notifications = data ?? [];
  let sent = 0;
  let failed = 0;
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: config.user,
      pass: config.appPassword,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    dnsTimeout: 10_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  for (const notification of notifications) {
    try {
      const email = buildCandidateEmail(notification, getSiteUrl());
      const result = await transporter.sendMail({
        from: config.from,
        to: notification.recipient_email,
        subject: notification.subject,
        html: email.html,
        text: email.text,
        replyTo: config.replyTo || config.user,
        headers: {
          "X-Entity-Ref-ID": notification.id,
          "X-Auto-Response-Suppress": "All",
        },
      });

      if (
        !result.messageId ||
        result.accepted.length === 0 ||
        result.rejected.length > 0
      ) {
        throw new Error("Gmail no aceptó el destinatario del mensaje.");
      }

      const { error: updateError } = await admin
        .from("candidate_email_notifications")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          provider_message_id: result.messageId,
          claimed_at: null,
        })
        .eq("id", notification.id);
      if (updateError) throw updateError;
      sent += 1;
    } catch (sendError) {
      const terminal = notification.attempts >= 5;
      const retryMinutes = Math.min(60, 2 ** notification.attempts);
      const { error: retryError } = await admin
        .from("candidate_email_notifications")
        .update({
          status: terminal ? "failed" : "pending",
          available_at: new Date(
            Date.now() + retryMinutes * 60_000,
          ).toISOString(),
          claimed_at: null,
          last_error:
            sendError instanceof Error
              ? sendError.message.slice(0, 500)
              : "Error desconocido al enviar el correo.",
        })
        .eq("id", notification.id);

      if (retryError) {
        console.error("Could not release candidate email notification", {
          notificationId: notification.id,
          error: retryError.message,
        });
      }
      failed += 1;
    }
  }

  return {
    claimed: notifications.length,
    configured: true,
    failed,
    sent,
  };
}

export async function processCandidateEmailQueueSafely(batchSize = 3) {
  try {
    return await processCandidateEmailQueue(batchSize);
  } catch (error) {
    console.error("Candidate email processing failed", error);
    return { claimed: 0, configured: true, failed: 0, sent: 0 };
  }
}
