"use client";

import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Filter,
  Plus,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatCard } from "@/components/data-display/stat-card";
import { StatusBadge } from "@/components/data-display/status-badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { FilterBar } from "@/components/forms/filter-bar";
import { FormSection } from "@/components/forms/form-section";
import { SearchInput } from "@/components/forms/search-input";
import { Stepper } from "@/components/forms/stepper";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { Drawer } from "@/components/overlays/drawer";
import { Modal } from "@/components/overlays/modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { NavigationItem } from "@/types";

const previewNavigation: NavigationItem[] = [
  { label: "Design System", href: "/design-system", icon: "dashboard" },
  { label: "Candidatos", href: "#data-table", icon: "users" },
  { label: "Formularios", href: "#forms", icon: "file" },
  { label: "Overlays", href: "#overlays", icon: "clipboard" },
];

const steps = [
  { id: "profile", label: "Perfil", description: "Datos personales" },
  { id: "vehicle", label: "Vehículo", description: "Licencia y placa" },
  { id: "documents", label: "Documentos", description: "Archivos requeridos" },
  { id: "review", label: "Revisión", description: "Confirmación final" },
];

type PreviewCandidate = {
  id: string;
  name: string;
  city: string;
  fleet: string;
  status: "En revisión" | "Aprobado" | "Observado" | "Nuevo";
};

const candidates: PreviewCandidate[] = [
  { id: "DRV-1048", name: "Andrea Martínez", city: "Tegucigalpa", fleet: "Centro", status: "En revisión" },
  { id: "DRV-1047", name: "Carlos Mejía", city: "San Pedro Sula", fleet: "Norte", status: "Aprobado" },
  { id: "DRV-1046", name: "José Rivera", city: "Tegucigalpa", fleet: "Sur", status: "Observado" },
  { id: "DRV-1045", name: "María López", city: "La Ceiba", fleet: "Atlántico", status: "Nuevo" },
];

const statusMap = {
  "En revisión": "pending",
  Aprobado: "success",
  Observado: "danger",
  Nuevo: "info",
} as const;

const columns: DataTableColumn<PreviewCandidate>[] = [
  {
    id: "candidate",
    header: "Candidato",
    cell: (row) => (
      <div>
        <p className="font-medium text-foreground">{row.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{row.id}</p>
      </div>
    ),
  },
  { id: "city", header: "Ciudad", cell: (row) => row.city },
  { id: "fleet", header: "Flota", cell: (row) => row.fleet },
  {
    id: "status",
    header: "Estado",
    cell: (row) => (
      <StatusBadge status={statusMap[row.status]}>{row.status}</StatusBadge>
    ),
  },
];

export function DesignSystemPreview() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [city, setCity] = useState("all");

  const filteredCandidates = useMemo(
    () =>
      candidates.filter((candidate) => {
        const matchesSearch =
          candidate.name.toLowerCase().includes(search.toLowerCase()) ||
          candidate.id.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = status === "all" || candidate.status === status;
        const matchesCity = city === "all" || candidate.city === city;
        return matchesSearch && matchesStatus && matchesCity;
      }),
    [city, search, status],
  );

  const activeFilterCount = Number(status !== "all") + Number(city !== "all");

  function clearFilters() {
    setStatus("all");
    setCity("all");
  }

  return (
    <AppShell
      navigation={previewNavigation}
      portalLabel="Sistema de diseño"
      topbarContext={
        <span className="text-sm text-muted-foreground">
          Catálogo interno <span className="mx-2 text-border">/</span> Fase 0
        </span>
      }
    >
      <div className="space-y-12">
        <PageHeader
          eyebrow="Fase 0"
          title="Design System"
          description="Componentes base, estados y patrones visuales para todos los portales del CRM."
          actions={
            <>
              <Button variant="outline">
                <Filter className="size-4" />
                Acción secundaria
              </Button>
              <Button>
                <Plus className="size-4" />
                Acción principal
              </Button>
            </>
          }
        />

        <section className="space-y-4" aria-labelledby="stats-title">
          <SectionHeading
            id="stats-title"
            title="Métricas"
            description="StatCard con tendencias y jerarquía visual consistente."
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Candidatos"
              value="1,284"
              helper="vs. mes anterior"
              icon={Users}
              trend={{ value: "12.5%", direction: "up" }}
            />
            <StatCard
              label="En revisión"
              value="86"
              helper="requieren atención"
              icon={Clock3}
              trend={{ value: "8 nuevos", direction: "neutral" }}
            />
            <StatCard
              label="Aprobados"
              value="742"
              helper="tasa de 57.8%"
              icon={CheckCircle2}
              trend={{ value: "4.2%", direction: "up" }}
            />
            <StatCard
              label="Documentos"
              value="38"
              helper="pendientes de revisión"
              icon={FileCheck2}
              trend={{ value: "3.1%", direction: "down" }}
            />
          </div>
        </section>

        <section className="space-y-4">
          <SectionHeading
            title="Estados"
            description="StatusBadge comunica estado sin depender únicamente del color."
          />
          <Card>
            <CardContent className="flex flex-wrap gap-3 p-5">
              <StatusBadge status="neutral">Nuevo</StatusBadge>
              <StatusBadge status="info">En revisión</StatusBadge>
              <StatusBadge status="pending">Pendiente</StatusBadge>
              <StatusBadge status="success">Aprobado</StatusBadge>
              <StatusBadge status="danger">Rechazado</StatusBadge>
              <StatusBadge status="blocked">Bloqueado</StatusBadge>
            </CardContent>
          </Card>
        </section>

        <section id="data-table" className="scroll-mt-24 space-y-4">
          <SectionHeading
            title="Búsqueda, filtros y tabla"
            description="Controles responsive y DataTable genérica con renderizado de celdas."
          />
          <FilterBar
            search={
              <SearchInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch("")}
                placeholder="Buscar candidato o ID..."
              />
            }
            resultCount={filteredCandidates.length}
            activeFilterCount={activeFilterCount}
            onClear={clearFilters}
          >
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Filtrar por estado">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="Nuevo">Nuevo</SelectItem>
                <SelectItem value="En revisión">En revisión</SelectItem>
                <SelectItem value="Aprobado">Aprobado</SelectItem>
                <SelectItem value="Observado">Observado</SelectItem>
              </SelectContent>
            </Select>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger aria-label="Filtrar por ciudad">
                <SelectValue placeholder="Ciudad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las ciudades</SelectItem>
                <SelectItem value="Tegucigalpa">Tegucigalpa</SelectItem>
                <SelectItem value="San Pedro Sula">San Pedro Sula</SelectItem>
                <SelectItem value="La Ceiba">La Ceiba</SelectItem>
              </SelectContent>
            </Select>
          </FilterBar>
          <DataTable
            columns={columns}
            data={filteredCandidates}
            getRowKey={(row) => row.id}
            emptyTitle="Sin coincidencias"
            emptyDescription="Prueba otro término o limpia los filtros aplicados."
          />
        </section>

        <section id="forms" className="scroll-mt-24 space-y-4">
          <SectionHeading
            title="Formularios y pasos"
            description="FormSection agrupa información relacionada y Stepper muestra progreso."
          />
          <Card>
            <CardHeader>
              <CardTitle>Registro de candidato</CardTitle>
              <CardDescription>Ejemplo visual del patrón multi-step.</CardDescription>
            </CardHeader>
            <CardContent>
              <Stepper steps={steps} currentStep={1} />
            </CardContent>
          </Card>
          <FormSection
            title="Información personal"
            description="Los campos están habilitados solo para probar estados de foco y responsive."
            actions={<Badge variant="secondary">Obligatorio</Badge>}
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="preview-name">Nombre completo</Label>
                <Input id="preview-name" placeholder="Nombre y apellidos" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-email">Correo electrónico</Label>
                <Input id="preview-email" type="email" placeholder="nombre@correo.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-phone">Teléfono</Label>
                <Input id="preview-phone" type="tel" placeholder="+504 0000-0000" />
              </div>
              <div className="space-y-2">
                <Label>Ciudad</Label>
                <Select>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona una ciudad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tegucigalpa">Tegucigalpa</SelectItem>
                    <SelectItem value="san-pedro-sula">San Pedro Sula</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </FormSection>
        </section>

        <section id="overlays" className="scroll-mt-24 space-y-4">
          <SectionHeading
            title="Modal y Drawer"
            description="Overlays accesibles para confirmaciones y tareas con contexto."
          />
          <Card>
            <CardContent className="flex flex-wrap gap-3 p-5">
              <Modal
                trigger={<Button>Abrir modal</Button>}
                title="Confirmar acción"
                description="Este es un ejemplo visual. No ejecutará ninguna operación."
                confirmLabel="Entendido"
              >
                <div className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                  Los modales se reservan para decisiones breves y de alta atención.
                </div>
              </Modal>
              <Drawer
                trigger={<Button variant="outline">Abrir drawer</Button>}
                title="Detalle del candidato"
                description="Panel lateral para revisar información sin perder contexto."
              >
                <div className="space-y-4">
                  <div className="rounded-lg border bg-background p-4">
                    <p className="text-sm font-medium">Andrea Martínez</p>
                    <p className="mt-1 text-xs text-muted-foreground">DRV-1048 · Tegucigalpa</p>
                  </div>
                  <LoadingState variant="spinner" label="Vista previa de contenido" />
                </div>
              </Drawer>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <SectionHeading
            title="Estados vacíos y carga"
            description="Feedback consistente para contenido sin datos y procesos asíncronos."
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <EmptyState
              title="No hay solicitudes pendientes"
              description="Las nuevas solicitudes internas aparecerán en esta sección."
              action={<Button variant="outline">Volver al resumen</Button>}
            />
            <LoadingState variant="cards" />
          </div>
          <LoadingState variant="table" />
        </section>

        <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
          <ArrowUpRight className="size-4 shrink-0 text-primary" />
          Esta página es un catálogo interno y no contiene lógica de negocio.
        </div>
      </div>
    </AppShell>
  );
}

type SectionHeadingProps = {
  id?: string;
  title: string;
  description: string;
};

function SectionHeading({ id, title, description }: SectionHeadingProps) {
  return (
    <div className="space-y-1">
      <h2 id={id} className="text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
