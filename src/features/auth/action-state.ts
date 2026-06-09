export type LoginState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialLoginState: LoginState = { status: "idle" };
