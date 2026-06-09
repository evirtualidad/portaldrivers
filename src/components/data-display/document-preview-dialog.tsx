"use client";

import { Eye } from "lucide-react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function DocumentPreviewDialog({
  url,
  title,
  compact = false,
}: {
  url: string;
  title: string;
  compact?: boolean;
}) {
  const pathname = (() => {
    try {
      return new URL(url).pathname.toLowerCase();
    } catch {
      return url.toLowerCase();
    }
  })();
  const isImage = /\.(jpe?g|png|webp|gif)$/.test(pathname);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size={compact ? "icon" : "sm"}>
          <Eye className="size-4" />
          {compact ? <span className="sr-only">Ver {title}</span> : "Ver archivo"}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[calc(100dvh-1rem)] max-h-[900px] max-w-5xl flex-col overflow-hidden p-3 sm:h-[calc(100dvh-2rem)] sm:p-5">
        <DialogHeader className="pr-8">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Vista previa del archivo cargado por el candidato.
          </DialogDescription>
        </DialogHeader>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border bg-black/30">
          {isImage ? (
            <Image
              src={url}
              alt={title}
              fill
              unoptimized
              sizes="100vw"
              className="object-contain"
            />
          ) : (
            <iframe
              src={`${url}#view=FitH`}
              title={`Vista previa: ${title}`}
              className="h-full w-full"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
