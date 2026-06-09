import "server-only";

import { cache } from "react";

import { getCandidateAttention } from "@/features/candidate/attention";
import { candidateDocumentTypes } from "@/features/candidate/constants";
import { createAdminClient } from "@/supabase/admin";

export const getCandidatePortalAttention = cache(async (userId: string) => {
  const admin = createAdminClient();
  const { data: candidate, error } = await admin
    .from("candidates")
    .select("id, full_name, current_status")
    .eq("user_id", userId)
    .single();
  if (error) throw new Error("No fue posible cargar las alertas del candidato.");

  const [historyResult, documentsResult] = await Promise.all([
    admin
      .from("candidate_status_history")
      .select("comment")
      .eq("candidate_id", candidate.id)
      .eq("new_status", "observado")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("candidate_documents")
      .select("status, document_type")
      .eq("candidate_id", candidate.id)
      .in(
        "document_type",
        candidateDocumentTypes.map((document) => document.value),
      ),
  ]);
  if (historyResult.error || documentsResult.error) {
    throw new Error("No fue posible cargar las alertas del candidato.");
  }

  const attention = getCandidateAttention({
      status: candidate.current_status,
      latestComment: historyResult.data?.comment ?? null,
      documentStatuses: (documentsResult.data ?? []).map(
        (document) => document.status,
      ),
    });

  return {
    ...attention,
    candidateName: candidate.full_name,
    currentStatus: candidate.current_status,
    documentRecords: documentsResult.data ?? [],
  };
});
