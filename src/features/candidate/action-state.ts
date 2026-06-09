export type CandidateActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialCandidateActionState: CandidateActionState = {
  status: "idle",
};
