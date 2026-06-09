"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Settings2,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { navigationIcons } from "@/components/layout/navigation-icons";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { NavigationItem } from "@/types";

type SidebarProps = {
  navigation: NavigationItem[];
  portalLabel: string;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  brandHref: string;
};

export function Sidebar({
  navigation,
  portalLabel,
  collapsed,
  onCollapsedChange,
  brandHref,
}: SidebarProps) {
  const pathname = usePathname();
  const [configurationOpen, setConfigurationOpen] = useState(true);
  const primaryItems = navigation.filter(
    (item) => item.group !== "configuration",
  );
  const configurationItems = navigation.filter(
    (item) => item.group === "configuration",
  );
  const configurationActive = configurationItems.some((item) =>
    isActivePath(pathname, item.href),
  );
  const showConfiguration = configurationOpen || configurationActive;

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border/70 bg-card/90 backdrop-blur-2xl transition-[width] duration-200 lg:flex",
        collapsed && "w-[76px]",
      )}
    >
      <div className="flex h-[72px] items-center border-b border-border/60 px-4">
        <div className={cn("overflow-hidden", collapsed && "w-9")}>
          <Brand compact={collapsed} href={brandHref} />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <p
          className={cn(
            "px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground",
            collapsed && "sr-only",
          )}
        >
          {portalLabel}
        </p>
        <nav className="mt-3 space-y-1">
          {primaryItems.map((item) => (
            <NavigationLink
              key={item.href}
              item={item}
              active={isActivePath(pathname, item.href)}
              collapsed={collapsed}
            />
          ))}
        </nav>

        {configurationItems.length > 0 && (
          <div className="mt-6 border-t border-border/60 pt-4">
            {collapsed ? (
              <div className="space-y-1">
                {configurationItems.map((item) => (
                  <NavigationLink
                    key={item.href}
                    item={item}
                    active={isActivePath(pathname, item.href)}
                    collapsed
                  />
                ))}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfigurationOpen((current) => !current)}
                  className="flex h-9 w-full items-center gap-2 rounded-lg px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  aria-expanded={showConfiguration}
                >
                  <Settings2 className="size-4" />
                  <span className="flex-1 text-left">Configuración</span>
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform",
                      showConfiguration && "rotate-180",
                    )}
                  />
                </button>
                {showConfiguration && (
                  <nav className="mt-2 space-y-1">
                    {configurationItems.map((item) => (
                      <NavigationLink
                        key={item.href}
                        item={item}
                        active={isActivePath(pathname, item.href)}
                        collapsed={false}
                      />
                    ))}
                  </nav>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-border/60 p-3">
        <Button
          variant="ghost"
          className={cn(
            "w-full text-muted-foreground",
            collapsed ? "px-0" : "justify-start",
          )}
          onClick={() => onCollapsedChange(!collapsed)}
          aria-label={collapsed ? "Expandir sidebar" : "Colapsar sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="size-4" />
          ) : (
            <>
              <ChevronLeft className="size-4" />
              Colapsar
            </>
          )}
        </Button>
      </div>
    </aside>
  );
}

function NavigationLink({
  item,
  active,
  collapsed,
}: {
  item: NavigationItem;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = navigationIcons[item.icon];

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-all hover:bg-accent hover:text-foreground",
        active &&
          "bg-foreground text-background shadow-sm hover:bg-foreground hover:text-background",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon className="size-[18px] shrink-0" />
      <span className={cn("min-w-0 flex-1", collapsed && "hidden")}>
        {item.label}
      </span>
      {item.attention && (
        <>
          <span
            className={cn(
              "size-2 shrink-0 rounded-full bg-warning ring-4 ring-warning/10",
              collapsed && "absolute right-2 top-2",
            )}
            aria-hidden="true"
          />
          <span className="sr-only">
            {item.attentionLabel ?? "Requiere atención"}
          </span>
        </>
      )}
    </Link>
  );
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
