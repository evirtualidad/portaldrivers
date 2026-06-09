import { Activity, CalendarClock, UserRound } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ConfigurationRequired } from "@/components/feedback/configuration-required";
import { requireAdmin } from "@/lib/permissions";
import { createAdminClient } from "@/supabase/admin";

export const metadata = {
  title: "Auditoría",
  robots: { index: false, follow: false },
};

export default async function AdminAuditPage() {
  const access = await requireAdmin();
  if (!access.configured) return <ConfigurationRequired />;

  const admin = createAdminClient();
  const { data: logs, error } = await admin
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, created_at, users(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new Error("No fue posible cargar el historial de auditoría.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Control interno"
        title="Auditoría"
        description="Últimas operaciones sensibles registradas por el sistema."
      />

      {logs?.length ? (
        <div className="grid gap-3">
          {logs.map((log) => {
            const actor = Array.isArray(log.users) ? log.users[0] : log.users;
            return (
              <Card key={log.id}>
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Activity className="size-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">{formatAction(log.action)}</p>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {log.entity_type}
                        {log.entity_id ? ` · ${log.entity_id}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="grid shrink-0 gap-1 text-xs text-muted-foreground sm:text-right">
                    <span className="inline-flex items-center gap-1.5 sm:justify-end">
                      <UserRound className="size-3.5" />
                      {actor?.full_name ?? "Sistema"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 sm:justify-end">
                      <CalendarClock className="size-3.5" />
                      {new Intl.DateTimeFormat("es-HN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(log.created_at))}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Activity}
          title="Aún no hay actividad"
          description="Las operaciones administrativas aparecerán aquí."
        />
      )}
    </div>
  );
}

function formatAction(action: string) {
  return action
    .split(".")
    .map((part) => part.replaceAll("_", " "))
    .join(" · ");
}
