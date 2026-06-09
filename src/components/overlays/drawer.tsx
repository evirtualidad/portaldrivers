"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type DrawerProps = {
  trigger: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  closeLabel?: string;
};

export function Drawer({
  trigger,
  title,
  description,
  children,
  side = "right",
  closeLabel = "Cerrar",
}: DrawerProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side={side}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline" className="w-full">
              {closeLabel}
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
