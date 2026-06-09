"use client";

import { Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { navigationIcons } from "@/components/layout/navigation-icons";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { NavigationItem } from "@/types";

export function MobilePortalNavigation({
  navigation,
  portalLabel,
}: {
  navigation: NavigationItem[];
  portalLabel: string;
}) {
  const pathname = usePathname();
  const [configurationOpen, setConfigurationOpen] = useState(false);
  const primaryItems = navigation.filter(
    (item) => item.group !== "configuration",
  );
  const configurationItems = navigation.filter(
    (item) => item.group === "configuration",
  );
  const itemCount = primaryItems.length + (configurationItems.length ? 1 : 0);

  function isActive(item: NavigationItem) {
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  return (
    <>
      <nav
        className="fixed inset-x-3 bottom-3 z-30 grid rounded-2xl border bg-card/90 p-1.5 shadow-xl backdrop-blur-2xl lg:hidden"
        style={{ gridTemplateColumns: `repeat(${itemCount}, minmax(0, 1fr))` }}
        aria-label={`Navegación de ${portalLabel}`}
      >
        {primaryItems.map((item) => {
          const Icon = navigationIcons[item.icon];
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium text-muted-foreground transition-colors sm:text-[11px]",
                active && "bg-foreground text-background shadow-sm",
              )}
            >
              <Icon className="size-[19px]" />
              <span className="max-w-full truncate">{item.label}</span>
              {item.attention && (
                <span className="absolute right-[24%] top-1.5 size-2 rounded-full bg-warning" />
              )}
            </Link>
          );
        })}

        {configurationItems.length > 0 && (
          <button
            type="button"
            onClick={() => setConfigurationOpen(true)}
            className={cn(
              "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium text-muted-foreground transition-colors sm:text-[11px]",
              configurationItems.some(isActive) &&
                "bg-foreground text-background shadow-sm",
            )}
          >
            <Settings2 className="size-[19px]" />
            Gestión
          </button>
        )}
      </nav>

      <Sheet open={configurationOpen} onOpenChange={setConfigurationOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-8">
          <SheetHeader>
            <SheetTitle>Configuración</SheetTitle>
            <SheetDescription>
              Administra la estructura operativa del sistema.
            </SheetDescription>
          </SheetHeader>
          <nav className="grid gap-2 sm:grid-cols-3">
            {configurationItems.map((item) => {
              const Icon = navigationIcons[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setConfigurationOpen(false)}
                  className="flex items-center gap-3 rounded-2xl border bg-background p-4 transition-colors hover:bg-accent"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
