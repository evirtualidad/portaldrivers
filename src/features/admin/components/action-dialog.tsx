"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  initialAdminActionState,
  type AdminActionState,
} from "@/features/admin/action-state";
import { ActionFeedback } from "@/features/admin/components/action-feedback";

type AdminAction = (
  state: AdminActionState,
  formData: FormData,
) => Promise<AdminActionState>;

type ActionDialogProps = {
  trigger: React.ReactNode;
  title: string;
  description: string;
  action: AdminAction;
  submitLabel: string;
  submitVariant?: React.ComponentProps<typeof Button>["variant"];
  children: (state: AdminActionState) => React.ReactNode;
};

export function ActionDialog({
  trigger,
  title,
  description,
  action,
  submitLabel,
  submitVariant,
  children,
}: ActionDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, setState] = useState<AdminActionState>(
    initialAdminActionState,
  );
  const [isProcessing, setIsProcessing] = useState(false);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && isProcessing) return;
      setOpen(nextOpen);
      if (nextOpen) {
        setState(initialAdminActionState);
        setFormKey((current) => current + 1);
      }
    },
    [isProcessing],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    setOpen(false);
    setIsProcessing(true);

    try {
      const result = await action(initialAdminActionState, formData);
      if (result.status === "success") {
        router.refresh();
        return;
      }

      setState(result);
      setOpen(true);
    } catch {
      setState({
        status: "error",
        message: "La operación no pudo completarse. Inténtalo nuevamente.",
      });
      setOpen(true);
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <form key={formKey} onSubmit={handleSubmit} className="space-y-5">
            <ActionFeedback state={state} />
            <div className="grid gap-4">{children(state)}</div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" variant={submitVariant}>
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {isProcessing && (
        <div
          className="fixed right-4 top-4 z-[70] flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-medium shadow-lg"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin text-primary" />
          Actualizando información...
        </div>
      )}
    </>
  );
}
