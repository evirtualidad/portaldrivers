import type { UserRole } from "./roles";

export type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
};
