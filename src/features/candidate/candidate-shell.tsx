"use client";

import {
  AlertCircle,
  Check,
  FileText,
  Home,
  LogOut,
  Moon,
  Route,
  Sun,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { usePortalTheme } from "@/hooks/use-portal-theme";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database";

const items = [
  { label: "Inicio", href: "/candidate/dashboard", icon: Home },
  { label: "Documentos", href: "/candidate/documents", icon: FileText },
  { label: "Mis datos", href: "/candidate/profile", icon: UserRound },
];

const journeySteps = ["Perfil", "Documentos", "Revisión", "Resultado"];

function journeyIndex(status: Enums<"candidate_status">) {
  if (["aprobado", "rechazado", "bloqueado", "activado"].includes(status)) {
    return 3;
  }
  if (["documentos_enviados", "en_revision", "observado"].includes(status)) {
    return 2;
  }
  return 1;
}

export function CandidateShell({
  children,
  candidateName,
  currentStatus,
  uploadedDocuments,
  profileAttention,
  documentsAttention,
}: {
  children: React.ReactNode;
  candidateName: string;
  currentStatus: Enums<"candidate_status">;
  uploadedDocuments: number;
  profileAttention: boolean;
  documentsAttention: boolean;
}) {
  const pathname = usePathname();
  const { ready: mounted, theme, toggleTheme } = usePortalTheme("candidate");
  const attentionJourneyIndex = profileAttention
    ? 0
    : documentsAttention
      ? 1
      : null;
  const activeJourneyIndex =
    attentionJourneyIndex ?? journeyIndex(currentStatus);
  const journeyFinished =
    currentStatus === "activado" && attentionJourneyIndex === null;

  function needsAttention(href: string) {
    if (href === "/candidate/profile") return profileAttention;
    if (href === "/candidate/documents") return documentsAttention;
    return false;
  }

  return (
    <div
      className={cn(
        "candidate-theme min-h-screen text-foreground transition-colors duration-300",
        mounted && theme === "dark" && "candidate-dark",
      )}
    >
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/candidate/dashboard"
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-sm shadow-primary/25">
              <Route className="size-5" />
            </span>
            <span className="hidden sm:block">
              <span className="block text-sm font-semibold tracking-tight">
                Tu proceso
              </span>
              <span className="block text-xs text-muted-foreground">
                Reclutamiento de conductores
              </span>
            </span>
          </Link>

          <nav
            className="hidden items-center rounded-full border bg-card/80 p-1 md:flex"
            aria-label="Navegación del candidato"
          >
            {items.map((item) => {
              const active = pathname === item.href;
              const attention = needsAttention(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:text-foreground",
                    active &&
                      "bg-foreground text-background shadow-sm hover:text-background",
                  )}
                >
                  {item.label}
                  {attention && (
                    <span
                      className="absolute right-1 top-1 size-2 rounded-full bg-warning ring-2 ring-card"
                      aria-label="Requiere atención"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <div className="hidden items-center gap-2 rounded-full border bg-card/80 py-1 pl-1 pr-3 sm:flex">
              <span className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {candidateName.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-28 truncate text-xs font-medium">
                {candidateName}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "light" ? "Activar modo oscuro" : "Activar modo claro"
              }
              className="rounded-full"
            >
              {theme === "light" ? (
                <Moon className="size-[18px]" />
              ) : (
                <Sun className="size-[18px]" />
              )}
            </Button>
            <form action={logoutAction}>
              <input type="hidden" name="destination" value="/" />
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label="Cerrar sesión"
              >
                <LogOut className="size-[18px]" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7">
        <div className="candidate-surface rounded-2xl border bg-card/80 px-4 py-4 backdrop-blur-xl sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Tu avance
            </p>
            <p className="text-xs text-muted-foreground">
              {uploadedDocuments}/3 documentos cargados
            </p>
          </div>
          <ol className="grid grid-cols-4">
            {journeySteps.map((step, index) => {
              const complete =
                index < activeJourneyIndex ||
                (journeyFinished && index === activeJourneyIndex);
              const active = index === activeJourneyIndex && !journeyFinished;
              const needsCorrection =
                attentionJourneyIndex !== null &&
                index === attentionJourneyIndex;

              return (
                <li key={step} className="relative">
                  {index < journeySteps.length - 1 && (
                    <span
                      className={cn(
                        "absolute left-1/2 top-3 h-0.5 w-full bg-secondary",
                        index < activeJourneyIndex && "bg-primary",
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative z-10 flex flex-col items-center gap-2 text-center">
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full border bg-card text-[10px] font-semibold text-muted-foreground transition-colors",
                        complete && "border-primary bg-primary text-white",
                        active &&
                          "border-primary text-primary ring-4 ring-primary/10",
                        needsCorrection &&
                          "border-warning bg-warning/10 text-warning ring-4 ring-warning/10",
                      )}
                    >
                      {needsCorrection ? (
                        <AlertCircle className="size-3.5" />
                      ) : complete ? (
                        <Check className="size-3.5" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-medium text-muted-foreground sm:text-xs",
                        (complete || active) && "text-foreground",
                        needsCorrection && "font-semibold text-warning",
                      )}
                    >
                      {step}
                      {needsCorrection && (
                        <span className="block text-[9px] sm:text-[10px]">
                          Corregir
                        </span>
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 py-7 pb-28 sm:px-6 sm:py-10 md:pb-10">
        {children}
      </main>

      <nav
        className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-3 rounded-2xl border bg-card/90 p-1.5 shadow-lg backdrop-blur-2xl md:hidden"
        aria-label="Navegación del candidato"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          const attention = needsAttention(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-muted-foreground transition-colors",
                active && "bg-foreground text-background",
              )}
            >
              <Icon className="size-[19px]" />
              {item.label}
              {attention && (
                <span
                  className="absolute right-[27%] top-1.5 size-2 rounded-full bg-warning"
                  aria-label="Requiere atención"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
