"use client";

import { useState } from "react";

import { MobilePortalNavigation } from "@/components/layout/mobile-portal-navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { usePortalTheme } from "@/hooks/use-portal-theme";
import { cn } from "@/lib/utils";
import type { NavigationItem } from "@/types";

type AppShellProps = {
  children: React.ReactNode;
  navigation: NavigationItem[];
  portalLabel: string;
  topbarContext?: React.ReactNode;
};

export function AppShell({
  children,
  navigation,
  portalLabel,
  topbarContext,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { ready: themeReady, theme, toggleTheme } = usePortalTheme("portal");
  const brandHref = navigation[0]?.href ?? "/";

  return (
    <div
      className={cn(
        "portal-theme min-h-screen text-foreground transition-colors duration-300",
        themeReady && theme === "dark" && "portal-dark",
      )}
    >
      <Sidebar
        navigation={navigation}
        portalLabel={portalLabel}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        brandHref={brandHref}
      />

      <div
        className={cn(
          "transition-[padding] duration-200 lg:pl-64",
          collapsed && "lg:pl-[76px]",
        )}
      >
        <Topbar
          context={topbarContext}
          brandHref={brandHref}
          theme={theme}
          onThemeToggle={toggleTheme}
        />
        <main className="mx-auto w-full max-w-[1440px] p-4 pb-28 sm:p-6 sm:pb-28 lg:p-8 lg:pb-8 xl:p-10">
          {children}
        </main>
      </div>

      <MobilePortalNavigation
        navigation={navigation}
        portalLabel={portalLabel}
      />
    </div>
  );
}
