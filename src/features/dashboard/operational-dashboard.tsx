"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileWarning,
  Gauge,
  Inbox,
  MapPin,
  Timer,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DistributionList } from "@/components/data-display/distribution-list";
import { StatCard } from "@/components/data-display/stat-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { TrendChart } from "@/components/data-display/trend-chart";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildDashboardMetrics,
  type DashboardCandidate,
  type DashboardDocument,
  type DashboardHistory,
  type DashboardPeriod,
} from "@/features/dashboard/analytics";
import { candidateStatusPresentation } from "@/features/candidate/presentation";

const periodLabels: Record<DashboardPeriod, string> = {
  "30": "Últimos 30 días",
  "90": "Últimos 90 días",
  "365": "Últimos 12 meses",
  all: "Todo el historial",
};

export function OperationalDashboard({
  candidates,
  history,
  documents,
  openRequests,
  candidateBasePath,
  scopeLabel,
}: {
  candidates: DashboardCandidate[];
  history: DashboardHistory[];
  documents: DashboardDocument[];
  openRequests: number;
  candidateBasePath: string;
  scopeLabel: string;
}) {
  const [period, setPeriod] = useState<DashboardPeriod>("90");
  const metrics = useMemo(
    () => buildDashboardMetrics({ candidates, history, documents, period }),
    [candidates, documents, history, period],
  );
  const statusItems = metrics.byStatus.map((item) => ({
    ...item,
    label:
      candidateStatusPresentation[
        item.label as keyof typeof candidateStatusPresentation
      ]?.label ?? item.label,
  }));

  return (
    <div className="space-y-6">
      <div className="portal-surface flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Período del reporte</p>
          <p className="text-xs text-muted-foreground">
            KPIs y distribuciones usan el período; las alertas muestran la carga actual.
          </p>
        </div>
        <Select
          value={period}
          onValueChange={(value) => setPeriod(value as DashboardPeriod)}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(periodLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Candidatos"
          value={String(metrics.total)}
          helper={scopeLabel}
          icon={Users}
          trend={metrics.periodTrend}
        />
        <StatCard
          label="Pendientes de revisión"
          value={String(metrics.pendingReview)}
          helper="documentos enviados, en revisión u observados"
          icon={Clock3}
        />
        <StatCard
          label="Tasa de aprobación"
          value={`${metrics.conversionRate}%`}
          helper="sobre decisiones finales"
          icon={UserCheck}
        />
        <StatCard
          label="Tiempo de revisión"
          value={formatDuration(metrics.averageReviewHours)}
          helper="promedio hasta aprobar o rechazar"
          icon={Timer}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <Card>
          <CardHeader>
            <CardTitle>Entrada de candidatos</CardTitle>
            <CardDescription>
              Evolución de nuevos registros durante {periodLabels[period].toLowerCase()}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart points={metrics.trend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Salud operativa</CardTitle>
            <CardDescription>Alertas que requieren seguimiento.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <HealthItem
              icon={FileWarning}
              label="Candidatos con documentos por revisar"
              value={metrics.candidatesWithPendingDocuments}
              warning={metrics.candidatesWithPendingDocuments > 0}
            />
            <HealthItem
              icon={AlertTriangle}
              label="Candidatos con documentos rechazados"
              value={metrics.candidatesWithRejectedDocuments}
              warning={metrics.candidatesWithRejectedDocuments > 0}
            />
            <HealthItem
              icon={Timer}
              label="Revisiones con más de 72 h"
              value={metrics.staleReviews}
              warning={metrics.staleReviews > 0}
            />
            <HealthItem
              icon={Inbox}
              label="Solicitudes internas abiertas"
              value={openRequests}
              warning={openRequests > 0}
            />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <ReportCard
          title="Por estado"
          description="Distribución actual del pipeline."
          items={statusItems}
        />
        <ReportCard
          title="Por ciudad"
          description="Ciudades con mayor volumen de candidatos."
          items={metrics.byCity.slice(0, 7)}
          icon={MapPin}
        />
        <ReportCard
          title="Por flota"
          description="Carga de reclutamiento por operación."
          items={metrics.byFleet.slice(0, 7)}
          icon={Gauge}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.72fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Registros recientes</CardTitle>
              <CardDescription>
                Últimos candidatos dentro del período seleccionado.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={candidateBasePath}>Ver todos</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.recentCandidates.length ? (
              metrics.recentCandidates.map((candidate) => {
                const status =
                  candidateStatusPresentation[candidate.current_status];
                return (
                  <Link
                    key={candidate.id}
                    href={`${candidateBasePath}/${candidate.id}`}
                    className="flex flex-col gap-2 rounded-xl border bg-background p-3 transition-colors hover:bg-accent sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {candidate.full_name}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {candidate.city_name} · {candidate.fleet_name} ·{" "}
                        {formatDate(candidate.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={status.tone}>
                      {status.label}
                    </StatusBadge>
                  </Link>
                );
              })
            ) : (
              <p className="text-sm text-muted-foreground">
                No hay candidatos en este período.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resultado del proceso</CardTitle>
            <CardDescription>
              Resumen de las decisiones acumuladas en el período.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <OutcomeItem
              label="Aprobados"
              value={metrics.approved}
              icon={CheckCircle2}
              tone="text-success"
            />
            <OutcomeItem
              label="Activados"
              value={metrics.activated}
              icon={UserCheck}
              tone="text-sky-400"
            />
            <OutcomeItem
              label="Rechazados"
              value={metrics.rejected}
              icon={AlertTriangle}
              tone="text-destructive"
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function ReportCard({
  title,
  description,
  items,
  icon: Icon,
}: {
  title: string;
  description: string;
  items: { label: string; value: number }[];
  icon?: typeof MapPin;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          {Icon && <Icon className="size-4 text-primary" />}
          <CardTitle>{title}</CardTitle>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <DistributionList items={items} />
      </CardContent>
    </Card>
  );
}

function HealthItem({
  icon: Icon,
  label,
  value,
  warning,
}: {
  icon: typeof Timer;
  label: string;
  value: number;
  warning: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-background p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Icon
          className={warning ? "size-4 text-warning" : "size-4 text-success"}
        />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function OutcomeItem({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof UserCheck;
  tone: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border bg-background p-4">
      <div className="flex items-center gap-3">
        <Icon className={`size-4 ${tone}`} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
      <span className="text-xl font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function formatDuration(hours: number | null) {
  if (hours === null) return "Sin datos";
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  return `${days < 10 ? days.toFixed(1) : Math.round(days)} días`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-HN", {
    dateStyle: "medium",
  }).format(new Date(value));
}
