"use client";

import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock3,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type {
  PortalNotificationItem,
  PortalNotificationsResponse,
} from "@/types/portal-notifications";

const toneStyles = {
  info: "bg-accent text-accent-foreground",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
};

const toneIcons = {
  info: Clock3,
  warning: AlertTriangle,
  danger: AlertTriangle,
};

export function NotificationCenter() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<PortalNotificationsResponse>({
    items: [],
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setFailed(false);

    try {
      const response = await fetch("/api/portal-notifications", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Notification request failed");
      setData((await response.json()) as PortalNotificationsResponse);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void loadNotifications();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [loadNotifications, pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="relative rounded-full"
        onClick={() => setOpen(true)}
        aria-label={
          data.total > 0
            ? `Notificaciones: ${data.total} pendientes`
            : "Notificaciones"
        }
      >
        <Bell className="size-4" />
        {data.total > 0 && (
          <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-4 text-white ring-2 ring-background">
            {data.total > 99 ? "99+" : data.total}
          </span>
        )}
      </Button>

      <SheetContent side="right" className="w-[92%] sm:max-w-md">
        <SheetHeader className="pr-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle>Centro de actividad</SheetTitle>
              <SheetDescription>
                Procesos y solicitudes que requieren seguimiento.
              </SheetDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full"
              onClick={() => void loadNotifications()}
              disabled={loading}
              aria-label="Actualizar notificaciones"
            >
              <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            </Button>
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          {failed ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="font-medium text-destructive">
                No pudimos actualizar la actividad
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Intenta nuevamente en unos segundos.
              </p>
            </div>
          ) : loading && data.items.length === 0 ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-2xl bg-muted"
                />
              ))}
            </div>
          ) : data.items.length > 0 ? (
            data.items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onOpen={() => setOpen(false)}
              />
            ))
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-background p-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-success/10 text-success">
                <CheckCircle2 className="size-6" />
              </span>
              <p className="mt-4 font-semibold">Todo está al día</p>
              <p className="mt-1 text-sm text-muted-foreground">
                No hay procesos ni solicitudes pendientes.
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function NotificationItem({
  item,
  onOpen,
}: {
  item: PortalNotificationItem;
  onOpen: () => void;
}) {
  const Icon = toneIcons[item.tone];

  return (
    <Link
      href={item.href}
      onClick={onOpen}
      className="group flex gap-3 rounded-2xl border bg-background p-4 transition-all hover:-translate-y-px hover:bg-accent/50 hover:shadow-sm"
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          toneStyles[item.tone],
        )}
      >
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className="font-semibold">{item.title}</span>
          <span className="flex min-w-6 shrink-0 items-center justify-center rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
            {item.count}
          </span>
        </span>
        <span className="mt-1 block text-sm leading-5 text-muted-foreground">
          {item.description}
        </span>
      </span>
    </Link>
  );
}
