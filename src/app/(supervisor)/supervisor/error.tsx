"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function SupervisorError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="max-w-md rounded-3xl border bg-card p-8 text-center portal-surface">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </span>
        <h1 className="mt-5 text-xl font-semibold">No pudimos cargar esta sección</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Intenta nuevamente para actualizar la información de tus flotas.
        </p>
        <Button className="mt-6" onClick={reset}>
          <RotateCcw className="size-4" />
          Intentar de nuevo
        </Button>
      </div>
    </div>
  );
}
