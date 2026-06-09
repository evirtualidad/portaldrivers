"use client";

import { Moon, Route, Sun } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { usePortalTheme } from "@/hooks/use-portal-theme";
import { cn } from "@/lib/utils";

export function CandidatePublicShell({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const { ready: mounted, theme, toggleTheme } = usePortalTheme("candidate");

  return (
    <main
      className={cn(
        "candidate-theme min-h-screen text-foreground transition-colors duration-300",
        mounted && theme === "dark" && "candidate-dark",
      )}
    >
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 sm:py-7">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white shadow-sm shadow-primary/25">
              <Route className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-tight">
                Tu proceso
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                Reclutamiento de conductores
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            {action}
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
          </div>
        </header>

        <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-12">
          <section className="hidden lg:block">
            <p className="inline-flex rounded-full border bg-card/80 px-3 py-1 text-xs font-semibold text-muted-foreground">
              Registro guiado
            </p>
            <h1 className="mt-5 max-w-xl text-5xl font-semibold tracking-[-0.055em]">
              Tu camino para conducir empieza aquí.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-muted-foreground">
              Una experiencia simple, segura y pensada para completar el proceso
              desde el teléfono sin perderte entre pantallas.
            </p>
            <div className="mt-8 grid max-w-lg gap-3">
              {[
                "Ingresa con Google",
                "Completa tus datos",
                "Carga documentos y recibe actualizaciones",
              ].map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl border bg-card/80 p-4 candidate-surface"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{item}</span>
                </div>
              ))}
            </div>
          </section>

          <section>{children}</section>
        </div>

        <footer className="flex flex-col gap-2 border-t py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Proceso seguro y verificado con Google.</span>
          <span>Portal exclusivo para candidatos.</span>
        </footer>
      </div>
    </main>
  );
}
