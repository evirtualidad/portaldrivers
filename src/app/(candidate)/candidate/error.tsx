"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function CandidateError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="max-w-md rounded-3xl border bg-card p-8 text-center candidate-surface">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </span>
        <h1 className="mt-5 text-xl font-semibold">No pudimos actualizar tu proceso</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Tus datos siguen seguros. Intenta cargar la información nuevamente.
        </p>
        <Button className="mt-6" onClick={reset}>
          <RotateCcw className="size-4" />
          Intentar de nuevo
        </Button>
      </div>
    </div>
  );
}
