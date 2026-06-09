"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { AdminActionState } from "@/features/admin/action-state";
import { ActionDialog } from "@/features/admin/components/action-dialog";

type DeleteDialogProps = {
  id: string;
  name: string;
  entityLabel: string;
  action: (
    state: AdminActionState,
    formData: FormData,
  ) => Promise<AdminActionState>;
  mode?: "delete" | "deactivate";
};

export function DeleteDialog({
  id,
  name,
  entityLabel,
  action,
  mode = "delete",
}: DeleteDialogProps) {
  const isDeactivate = mode === "deactivate";
  const verb = isDeactivate ? "Desactivar" : "Eliminar";

  return (
    <ActionDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label={`${verb} ${name}`}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      }
      title={`${verb} ${entityLabel}`}
      description={
        isDeactivate
          ? `Se bloqueará el acceso de "${name}" conservando su historial.`
          : `Esta acción eliminará "${name}". No se puede deshacer.`
      }
      action={action}
      submitLabel={verb}
      submitVariant="destructive"
    >
      {() => (
        <>
          <input type="hidden" name="id" value={id} />
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-muted-foreground">
            {isDeactivate
              ? "La cuenta dejará de iniciar sesión y podrá reactivarse desde su edición."
              : "El sistema validará las relaciones existentes antes de completar la eliminación."}
          </div>
        </>
      )}
    </ActionDialog>
  );
}
