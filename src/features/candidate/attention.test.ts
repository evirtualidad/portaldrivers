import { describe, expect, it } from "vitest";

import { getCandidateAttention } from "./attention";

describe("getCandidateAttention", () => {
  it("does not flag finalized candidates without observations", () => {
    expect(
      getCandidateAttention({
        status: "activado",
        latestComment: "[documentos] reemplazar foto",
        documentStatuses: ["approved"],
      }),
    ).toEqual({ profile: false, documents: false, message: null });
  });

  it("routes rejected documents to the document correction flow", () => {
    expect(
      getCandidateAttention({
        status: "observado",
        latestComment: "Documento rechazado: imagen borrosa",
        documentStatuses: ["approved", "rejected"],
      }),
    ).toEqual({
      profile: false,
      documents: true,
      message: "Documento rechazado: imagen borrosa",
    });
  });

  it("routes profile observations to profile correction", () => {
    expect(
      getCandidateAttention({
        status: "observado",
        latestComment: "[perfil] Completa tu nombre legal",
        documentStatuses: ["approved"],
      }),
    ).toEqual({
      profile: true,
      documents: false,
      message: "Completa tu nombre legal",
    });
  });
});
