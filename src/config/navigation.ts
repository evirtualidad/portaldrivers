import type { NavigationItem } from "@/types";

export const supervisorNavigation: NavigationItem[] = [
  { label: "Resumen", href: "/supervisor/dashboard", icon: "dashboard" },
  { label: "Candidatos", href: "/supervisor/candidates", icon: "users" },
  { label: "Solicitudes", href: "/supervisor/requests", icon: "clipboard" },
];

export const adminNavigation: NavigationItem[] = [
  { label: "Resumen", href: "/admin/dashboard", icon: "dashboard" },
  { label: "Candidatos", href: "/admin/candidates", icon: "users" },
  { label: "Solicitudes", href: "/admin/requests", icon: "clipboard" },
  { label: "Auditoría", href: "/admin/audit", icon: "history" },
  {
    label: "Ciudades",
    href: "/admin/cities",
    icon: "map",
    group: "configuration",
  },
  {
    label: "Flotas",
    href: "/admin/fleets",
    icon: "building",
    group: "configuration",
  },
  {
    label: "Supervisores",
    href: "/admin/supervisors",
    icon: "users",
    group: "configuration",
  },
];
