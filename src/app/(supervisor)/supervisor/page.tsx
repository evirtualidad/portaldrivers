import { StaffPortalLogin } from "@/features/auth/staff-portal-login";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";

export const metadata = {
  title: "Acceso del supervisor",
  robots: { index: false, follow: false },
};

export default async function SupervisorLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await redirectAuthenticatedUser();
  const { next } = await searchParams;
  return <StaffPortalLogin portal="supervisor" next={next} />;
}
