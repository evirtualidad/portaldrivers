import type { Enums } from "@/types/database";

export type CandidateAttention = {
  profile: boolean;
  documents: boolean;
  message: string | null;
};

export function getCandidateAttention({
  status,
  latestComment,
  documentStatuses,
}: {
  status: Enums<"candidate_status">;
  latestComment: string | null;
  documentStatuses: Enums<"document_status">[];
}): CandidateAttention {
  if (status !== "observado") {
    return { profile: false, documents: false, message: null };
  }

  const hasRejectedDocuments = documentStatuses.includes("rejected");
  const normalizedComment = latestComment?.toLocaleLowerCase("es") ?? "";
  const markedProfile = normalizedComment.startsWith("[perfil]");
  const markedDocuments =
    normalizedComment.startsWith("[documentos]") ||
    normalizedComment.startsWith("documento rechazado");
  const message =
    latestComment?.replace(/^\[(perfil|documentos)\]\s*/i, "") ?? null;

  return {
    profile: markedProfile || (!markedDocuments && !hasRejectedDocuments),
    documents: markedDocuments || hasRejectedDocuments,
    message,
  };
}
