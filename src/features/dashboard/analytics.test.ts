import { describe, expect, it } from "vitest";

import { buildDashboardMetrics } from "./analytics";

describe("buildDashboardMetrics", () => {
  it("counts candidates with pending documents instead of individual files", () => {
    const metrics = buildDashboardMetrics({
      period: "all",
      candidates: [
        {
          id: "candidate-1",
          full_name: "Uno",
          city_name: "Ciudad",
          fleet_name: "Flota",
          current_status: "en_revision",
          created_at: "2026-06-01T00:00:00.000Z",
        },
        {
          id: "candidate-2",
          full_name: "Dos",
          city_name: "Ciudad",
          fleet_name: "Flota",
          current_status: "en_revision",
          created_at: "2026-06-01T00:00:00.000Z",
        },
      ],
      history: [],
      documents: [
        { candidate_id: "candidate-1", document_type: "profile_photo", status: "pending" },
        { candidate_id: "candidate-1", document_type: "dni", status: "pending" },
        { candidate_id: "candidate-1", document_type: "driver_license", status: "pending" },
        { candidate_id: "candidate-2", document_type: "profile_photo", status: "approved" },
      ],
    });

    expect(metrics.candidatesWithPendingDocuments).toBe(1);
  });

  it("calculates review duration from review to decision", () => {
    const metrics = buildDashboardMetrics({
      period: "all",
      candidates: [
        {
          id: "candidate-1",
          full_name: "Uno",
          city_name: "Ciudad",
          fleet_name: "Flota",
          current_status: "aprobado",
          created_at: "2026-06-01T00:00:00.000Z",
        },
      ],
      documents: [],
      history: [
        {
          candidate_id: "candidate-1",
          new_status: "en_revision",
          created_at: "2026-06-02T08:00:00.000Z",
        },
        {
          candidate_id: "candidate-1",
          new_status: "aprobado",
          created_at: "2026-06-02T14:00:00.000Z",
        },
      ],
    });

    expect(metrics.averageReviewHours).toBe(6);
    expect(metrics.conversionRate).toBe(100);
  });
});
