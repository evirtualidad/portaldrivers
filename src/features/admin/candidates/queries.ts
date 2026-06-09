import "server-only";

import { candidateDocumentTypes } from "@/features/candidate/constants";
import { createAdminClient } from "@/supabase/admin";
import type { Enums } from "@/types/database";

export type AdminCandidateListItem = {
  id: string;
  full_name: string;
  dni: string;
  phone: string;
  email: string | null;
  license_number: string;
  vehicle_plate: string;
  vehicle_type: string;
  current_status: Enums<"candidate_status">;
  city_id: string;
  city_name: string;
  fleet_id: string;
  fleet_name: string;
  created_at: string;
  approved_documents: number;
  uploaded_documents: number;
};

export async function getAdminCandidates() {
  const admin = createAdminClient();
  const [candidatesResult, citiesResult, fleetsResult, documentsResult] =
    await Promise.all([
      admin
        .from("candidates")
        .select(
          "id, full_name, dni, phone, email, license_number, vehicle_plate, vehicle_type, current_status, city_id, fleet_id, created_at",
        )
        .order("created_at", { ascending: false }),
      admin.from("cities").select("id, name").order("name"),
      admin.from("fleets").select("id, name").order("name"),
      admin
        .from("candidate_documents")
        .select("candidate_id, status, document_type")
        .in(
          "document_type",
          candidateDocumentTypes.map((document) => document.value),
        ),
    ]);

  if (
    candidatesResult.error ||
    citiesResult.error ||
    fleetsResult.error ||
    documentsResult.error
  ) {
    throw new Error("No fue posible cargar la bandeja de candidatos.");
  }

  const cities = new Map(
    (citiesResult.data ?? []).map((city) => [city.id, city.name]),
  );
  const fleets = new Map(
    (fleetsResult.data ?? []).map((fleet) => [fleet.id, fleet.name]),
  );
  const documentCounts = new Map<
    string,
    { uploaded: number; approved: number }
  >();
  for (const document of documentsResult.data ?? []) {
    const counts = documentCounts.get(document.candidate_id) ?? {
      uploaded: 0,
      approved: 0,
    };
    counts.uploaded += 1;
    if (document.status === "approved") counts.approved += 1;
    documentCounts.set(document.candidate_id, counts);
  }

  const candidates: AdminCandidateListItem[] = (candidatesResult.data ?? []).map(
    (candidate) => {
      const counts = documentCounts.get(candidate.id) ?? {
        uploaded: 0,
        approved: 0,
      };
      return {
        ...candidate,
        city_name: cities.get(candidate.city_id) ?? "Ciudad no disponible",
        fleet_name: fleets.get(candidate.fleet_id) ?? "Flota no disponible",
        uploaded_documents: counts.uploaded,
        approved_documents: counts.approved,
      };
    },
  );

  return {
    candidates,
    cities: citiesResult.data ?? [],
    fleets: fleetsResult.data ?? [],
  };
}

export async function getAdminCandidateDetail(candidateId: string) {
  const admin = createAdminClient();
  const [candidateResult, documentsResult, historyResult, commentsResult] = await Promise.all([
    admin
      .from("candidates")
      .select("*")
      .eq("id", candidateId)
      .maybeSingle(),
    admin
      .from("candidate_documents")
      .select(
        "id, document_type, file_url, status, rejection_reason, reviewed_by, reviewed_at, created_at, updated_at",
      )
      .eq("candidate_id", candidateId)
      .in(
        "document_type",
        candidateDocumentTypes.map((document) => document.value),
      )
      .order("created_at"),
    admin
      .from("candidate_status_history")
      .select("id, previous_status, new_status, comment, created_at")
      .eq("candidate_id", candidateId)
      .order("created_at", { ascending: false }),
    admin
      .from("candidate_comments")
      .select("id, author_id, comment, created_at")
      .eq("candidate_id", candidateId)
      .order("created_at", { ascending: false }),
  ]);

  if (
    candidateResult.error ||
    documentsResult.error ||
    historyResult.error ||
    commentsResult.error
  ) {
    throw new Error("No fue posible cargar el expediente del candidato.");
  }
  if (!candidateResult.data) return null;

  const candidate = candidateResult.data;
  const commentAuthorIds = [
    ...new Set((commentsResult.data ?? []).map((comment) => comment.author_id)),
  ];
  const [cityResult, fleetResult, authorsResult] = await Promise.all([
    admin.from("cities").select("name").eq("id", candidate.city_id).single(),
    admin.from("fleets").select("name").eq("id", candidate.fleet_id).single(),
    commentAuthorIds.length
      ? admin.from("users").select("id, full_name").in("id", commentAuthorIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (cityResult.error || fleetResult.error || authorsResult.error) {
    throw new Error("No fue posible cargar la asignación del candidato.");
  }

  const authorNames = new Map(
    (authorsResult.data ?? []).map((author) => [author.id, author.full_name]),
  );
  const documents = await Promise.all(
    (documentsResult.data ?? []).map(async (document) => {
      const { data } = await admin.storage
        .from("candidate-documents")
        .createSignedUrl(document.file_url, 600);
      return { ...document, signedUrl: data?.signedUrl ?? null };
    }),
  );
  const requiredTypes = new Set(
    candidateDocumentTypes.map((document) => document.value),
  );
  const approvedRequiredDocuments = documents.filter(
    (document) =>
      requiredTypes.has(
        document.document_type as (typeof candidateDocumentTypes)[number]["value"],
      ) && document.status === "approved",
  ).length;

  return {
    candidate: {
      ...candidate,
      city_name: cityResult.data.name,
      fleet_name: fleetResult.data.name,
    },
    documents,
    history: historyResult.data ?? [],
    comments: (commentsResult.data ?? []).map((comment) => ({
      id: comment.id,
      comment: comment.comment,
      created_at: comment.created_at,
      author_name: authorNames.get(comment.author_id) ?? "Supervisor",
    })),
    approvedRequiredDocuments,
    allRequiredDocumentsApproved:
      approvedRequiredDocuments === candidateDocumentTypes.length,
  };
}
