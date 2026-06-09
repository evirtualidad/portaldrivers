"use client";

import { usePathname } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import type { NavigationItem } from "@/types";

export function RolePortalLayout({
  children,
  rootPath,
  navigation,
  portalLabel,
}: {
  children: React.ReactNode;
  rootPath: "/admin" | "/supervisor";
  navigation: NavigationItem[];
  portalLabel: string;
}) {
  const pathname = usePathname();

  if (pathname === rootPath) return children;

  return (
    <AppShell navigation={navigation} portalLabel={portalLabel}>
      {children}
    </AppShell>
  );
}
