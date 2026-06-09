import type { Enums } from "./database";

export const userRoles = ["CANDIDATE", "FLEET_SUPERVISOR", "ADMIN"] as const;

export type UserRole = Enums<"user_role">;
