import type { Enums } from "@/types/database";

export type DashboardCandidate = {
  id: string;
  full_name: string;
  city_name: string;
  fleet_name: string;
  current_status: Enums<"candidate_status">;
  created_at: string;
};

export type DashboardHistory = {
  candidate_id: string;
  new_status: Enums<"candidate_status">;
  created_at: string;
};

export type DashboardDocument = {
  candidate_id: string;
  status: Enums<"document_status">;
  document_type: string;
};

export type DashboardPeriod = "30" | "90" | "365" | "all";

const pendingStatuses: Enums<"candidate_status">[] = [
  "documentos_enviados",
  "en_revision",
  "observado",
];

export function buildDashboardMetrics({
  candidates,
  history,
  documents,
  period,
  now = new Date(),
}: {
  candidates: DashboardCandidate[];
  history: DashboardHistory[];
  documents: DashboardDocument[];
  period: DashboardPeriod;
  now?: Date;
}) {
  const days = period === "all" ? null : Number(period);
  const periodStart = days
    ? new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
    : null;
  const previousStart = days
    ? new Date(now.getTime() - days * 2 * 24 * 60 * 60 * 1000)
    : null;
  const filteredCandidates = candidates.filter(
    (candidate) =>
      !periodStart || new Date(candidate.created_at) >= periodStart,
  );
  const filteredIds = new Set(filteredCandidates.map((candidate) => candidate.id));
  const previousCount =
    periodStart && previousStart
      ? candidates.filter((candidate) => {
          const createdAt = new Date(candidate.created_at);
          return createdAt >= previousStart && createdAt < periodStart;
        }).length
      : 0;
  const trend = getTrend(filteredCandidates, days ?? 365, now);
  const byCity = groupBy(filteredCandidates, (candidate) => candidate.city_name);
  const byFleet = groupBy(filteredCandidates, (candidate) => candidate.fleet_name);
  const byStatus = groupBy(
    filteredCandidates,
    (candidate) => candidate.current_status,
  );
  const decided = filteredCandidates.filter((candidate) =>
    ["aprobado", "activado", "rechazado"].includes(candidate.current_status),
  );
  const successful = decided.filter((candidate) =>
    ["aprobado", "activado"].includes(candidate.current_status),
  ).length;
  const reviewDurations = getReviewDurations(history, filteredIds, periodStart);
  const pendingReview = filteredCandidates.filter((candidate) =>
    pendingStatuses.includes(candidate.current_status),
  ).length;
  const staleReviews = getStaleReviewCount(history, filteredCandidates, now);
  const relevantDocuments = documents.filter(
    (document) =>
      filteredIds.has(document.candidate_id) &&
      ["profile_photo", "dni", "driver_license"].includes(
        document.document_type,
      ),
  );
  const candidatesWithPendingDocuments = new Set(
    relevantDocuments
      .filter((document) => document.status === "pending")
      .map((document) => document.candidate_id),
  ).size;
  const candidatesWithRejectedDocuments = new Set(
    relevantDocuments
      .filter((document) => document.status === "rejected")
      .map((document) => document.candidate_id),
  ).size;

  return {
    candidates: filteredCandidates,
    total: filteredCandidates.length,
    pendingReview,
    approved: filteredCandidates.filter((candidate) =>
      ["aprobado", "activado"].includes(candidate.current_status),
    ).length,
    rejected: filteredCandidates.filter(
      (candidate) => candidate.current_status === "rechazado",
    ).length,
    activated: filteredCandidates.filter(
      (candidate) => candidate.current_status === "activado",
    ).length,
    conversionRate: decided.length
      ? Math.round((successful / decided.length) * 100)
      : 0,
    averageReviewHours: reviewDurations.length
      ? reviewDurations.reduce((sum, value) => sum + value, 0) /
        reviewDurations.length
      : null,
    candidatesWithPendingDocuments,
    candidatesWithRejectedDocuments,
    staleReviews,
    byCity,
    byFleet,
    byStatus,
    trend,
    periodTrend: getPeriodTrend(filteredCandidates.length, previousCount, period),
    recentCandidates: [...filteredCandidates]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5),
  };
}

function groupBy<T>(items: T[], getLabel: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const label = getLabel(item);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "es"));
}

function getTrend(
  candidates: DashboardCandidate[],
  periodDays: number,
  now: Date,
) {
  const bucketCount = 8;
  const bucketDays = Math.max(Math.ceil(periodDays / bucketCount), 1);
  return Array.from({ length: bucketCount }, (_, index) => {
    const end = new Date(
      now.getTime() - (bucketCount - index - 1) * bucketDays * 86400000,
    );
    const start = new Date(end.getTime() - bucketDays * 86400000);
    const value = candidates.filter((candidate) => {
      const createdAt = new Date(candidate.created_at);
      return createdAt >= start && createdAt < end;
    }).length;
    return {
      label: new Intl.DateTimeFormat("es-HN", {
        day: "2-digit",
        month: "short",
      }).format(start),
      value,
    };
  });
}

function getReviewDurations(
  history: DashboardHistory[],
  candidateIds: Set<string>,
  periodStart: Date | null,
) {
  const byCandidate = new Map<string, DashboardHistory[]>();
  for (const item of history) {
    if (!candidateIds.has(item.candidate_id)) continue;
    const items = byCandidate.get(item.candidate_id) ?? [];
    items.push(item);
    byCandidate.set(item.candidate_id, items);
  }

  const durations: number[] = [];
  for (const items of byCandidate.values()) {
    const ordered = items.sort((a, b) => a.created_at.localeCompare(b.created_at));
    const review = ordered.find((item) => item.new_status === "en_revision");
    if (!review) continue;
    const decision = ordered.find(
      (item) =>
        item.created_at > review.created_at &&
        ["aprobado", "rechazado"].includes(item.new_status),
    );
    if (!decision || (periodStart && new Date(decision.created_at) < periodStart)) {
      continue;
    }
    durations.push(
      (new Date(decision.created_at).getTime() -
        new Date(review.created_at).getTime()) /
        3600000,
    );
  }
  return durations;
}

function getStaleReviewCount(
  history: DashboardHistory[],
  candidates: DashboardCandidate[],
  now: Date,
) {
  const reviewingIds = new Set(
    candidates
      .filter((candidate) =>
        ["en_revision", "observado"].includes(candidate.current_status),
      )
      .map((candidate) => candidate.id),
  );
  const latestReview = new Map<string, string>();
  for (const item of history) {
    if (!reviewingIds.has(item.candidate_id)) continue;
    const current = latestReview.get(item.candidate_id);
    if (
      item.new_status === "en_revision" &&
      (!current || item.created_at > current)
    ) {
      latestReview.set(item.candidate_id, item.created_at);
    }
  }
  return [...latestReview.values()].filter(
    (createdAt) => now.getTime() - new Date(createdAt).getTime() > 72 * 3600000,
  ).length;
}

function getPeriodTrend(
  current: number,
  previous: number,
  period: DashboardPeriod,
) {
  if (period === "all") return undefined;
  if (previous === 0) {
    return {
      value: current ? "Período inicial" : "Sin variación",
      direction: "neutral" as const,
    };
  }
  const change = Math.round(((current - previous) / previous) * 100);
  return {
    value: `${Math.abs(change)}% vs. período anterior`,
    direction: change > 0 ? ("up" as const) : change < 0 ? ("down" as const) : ("neutral" as const),
  };
}
