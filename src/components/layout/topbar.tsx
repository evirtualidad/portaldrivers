"use client";

import { LogOut, Moon, Sun, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { NotificationCenter } from "@/components/layout/notification-center";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";

type TopbarProps = {
  context?: ReactNode;
  brandHref: string;
  theme: "light" | "dark";
  onThemeToggle: () => void;
};

export function Topbar({
  context,
  brandHref,
  theme,
  onThemeToggle,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/80 px-4 backdrop-blur-2xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <div className="lg:hidden">
          <Brand compact href={brandHref} />
        </div>
        <div className="hidden min-w-0 lg:block">
          {context ?? (
            <p className="truncate text-sm text-muted-foreground">
              Centro de operaciones de reclutamiento
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <NotificationCenter />
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={onThemeToggle}
          aria-label={
            theme === "light" ? "Activar modo oscuro" : "Activar modo claro"
          }
        >
          {theme === "light" ? (
            <Moon className="size-4" />
          ) : (
            <Sun className="size-4" />
          )}
        </Button>
        <div
          className="ml-1 hidden size-9 items-center justify-center rounded-full border bg-card text-xs font-semibold text-muted-foreground shadow-sm sm:flex"
          aria-label="Perfil de usuario"
        >
          <UserRound className="size-4" />
        </div>
        <form action={logoutAction}>
          <input
            type="hidden"
            name="destination"
            value={brandHref.startsWith("/supervisor") ? "/supervisor" : "/admin"}
          />
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label="Cerrar sesión"
          >
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
