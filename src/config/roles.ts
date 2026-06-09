import type { UserRole } from "@/types";

export const roleHome: Record<UserRole, string> = {
  CANDIDATE: "/candidate/dashboard",
  FLEET_SUPERVISOR: "/supervisor/dashboard",
  ADMIN: "/admin/dashboard",
};
