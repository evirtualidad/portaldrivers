import { getCandidatePortalAttention } from "@/features/candidate/attention-query";
import { CandidateShell } from "@/features/candidate/candidate-shell";
import { requireRole } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function CandidateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await requireRole("CANDIDATE");

  if (!access.configured) {
    return (
      <CandidateShell
        candidateName="Candidato"
        currentStatus="nuevo"
        uploadedDocuments={0}
        profileAttention={false}
        documentsAttention={false}
      >
        {children}
      </CandidateShell>
    );
  }

  const attention = await getCandidatePortalAttention(access.userId);

  return (
    <CandidateShell
      candidateName={attention.candidateName}
      currentStatus={attention.currentStatus}
      uploadedDocuments={
        new Set(
          attention.documentRecords.map((document) => document.document_type),
        )
          .size
      }
      profileAttention={attention.profile}
      documentsAttention={attention.documents}
    >
      {children}
    </CandidateShell>
  );
}
