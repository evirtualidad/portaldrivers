"use client";

import {
  ArrowRight,
  CalendarDays,
  Columns3,
  FileCheck2,
  List,
  MapPin,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FilterBar } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminCandidateListItem } from "@/features/admin/candidates/queries";
import { candidateStatusPresentation } from "@/features/candidate/presentation";
import type { Enums } from "@/types/database";

const candidateStatuses = Object.keys(
  candidateStatusPresentation,
) as Enums<"candidate_status">[];

export function AdminCandidateManager({
  candidates,
  cities,
  fleets,
}: {
  candidates: AdminCandidateListItem[];
  cities: { id: string; name: string }[];
  fleets: { id: string; name: string }[];
}) {
  const [search, setSearch] = useState("");
  const [cityId, setCityId] = useState("all");
  const [fleetId, setFleetId] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [view, setView] = useState<"list" | "board">("list");

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    return candidates.filter((candidate) => {
      const searchable = [
        candidate.full_name,
        candidate.dni,
        candidate.phone,
        candidate.email ?? "",
        candidate.vehicle_plate,
      ]
        .join(" ")
        .toLocaleLowerCase("es");
      const createdDate = candidate.created_at.slice(0, 10);
      return (
        (!term || searchable.includes(term)) &&
        (cityId === "all" || candidate.city_id === cityId) &&
        (fleetId === "all" || candidate.fleet_id === fleetId) &&
        (status === "all" || candidate.current_status === status) &&
        (!dateFrom || createdDate >= dateFrom) &&
        (!dateTo || createdDate <= dateTo)
      );
    });
  }, [candidates, cityId, dateFrom, dateTo, fleetId, search, status]);

  const columns: DataTableColumn<AdminCandidateListItem>[] = [
    {
      id: "candidate",
      header: "Candidato",
      cell: (candidate) => (
        <div className="flex min-w-52 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <UserRound className="size-4 text-primary" />
          </span>
          <div className="min-w-0">
            <Link
              href={`/admin/candidates/${candidate.id}`}
              className="block truncate font-medium text-foreground hover:text-primary"
            >
              {candidate.full_name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              DNI {candidate.dni} · {candidate.phone}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "assignment",
      header: "Asignación",
      className: "hidden md:table-cell",
      cell: (candidate) => (
        <div>
          <p className="font-medium">{candidate.fleet_name}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" />
            {candidate.city_name}
          </p>
        </div>
      ),
    },
    {
      id: "documents",
      header: "Documentos",
      className: "hidden lg:table-cell",
      cell: (candidate) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <FileCheck2 className="size-3.5" />
          {candidate.approved_documents}/3 aprobados
        </span>
      ),
    },
    {
      id: "date",
      header: "Registro",
      className: "hidden xl:table-cell",
      cell: (candidate) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <CalendarDays className="size-3.5" />
          {new Intl.DateTimeFormat("es-HN", { dateStyle: "medium" }).format(
            new Date(candidate.created_at),
          )}
        </span>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (candidate) => {
        const presentation = candidateStatusPresentation[candidate.current_status];
        return <StatusBadge status={presentation.tone}>{presentation.label}</StatusBadge>;
      },
    },
    {
      id: "actions",
      header: <span className="sr-only">Abrir expediente</span>,
      className: "w-12 text-right",
      cell: (candidate) => (
        <Button asChild variant="ghost" size="icon">
          <Link href={`/admin/candidates/${candidate.id}`}>
            <ArrowRight className="size-4" />
            <span className="sr-only">Abrir expediente</span>
          </Link>
        </Button>
      ),
    },
  ];

  const activeFilterCount =
    Number(cityId !== "all") +
    Number(fleetId !== "all") +
    Number(status !== "all") +
    Number(Boolean(dateFrom)) +
    Number(Boolean(dateTo));

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <div className="inline-flex rounded-xl border bg-card p-1">
          <Button
            type="button"
            size="sm"
            variant={view === "list" ? "default" : "ghost"}
            onClick={() => setView("list")}
            aria-pressed={view === "list"}
          >
            <List className="size-4" />
            Lista
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === "board" ? "default" : "ghost"}
            onClick={() => setView("board")}
            aria-pressed={view === "board"}
          >
            <Columns3 className="size-4" />
            Tablero
          </Button>
        </div>
      </div>
      <FilterBar
        search={
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onClear={() => setSearch("")}
            placeholder="Buscar nombre, DNI, teléfono o placa..."
          />
        }
        resultCount={filtered.length}
        activeFilterCount={activeFilterCount}
        onClear={() => {
          setCityId("all");
          setFleetId("all");
          setStatus("all");
          setDateFrom("");
          setDateTo("");
        }}
      >
        <Select value={cityId} onValueChange={setCityId}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las ciudades</SelectItem>
            {cities.map((city) => <SelectItem key={city.id} value={city.id}>{city.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={fleetId} onValueChange={setFleetId}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las flotas</SelectItem>
            {fleets.map((fleet) => <SelectItem key={fleet.id} value={fleet.id}>{fleet.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {candidateStatuses.map((value) => (
              <SelectItem key={value} value={value}>
                {candidateStatusPresentation[value].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <div className="space-y-1">
            <Label htmlFor="admin-date-from" className="text-xs text-muted-foreground">Desde</Label>
            <Input id="admin-date-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={(event) => setDateFrom(event.target.value)} className="min-w-0 sm:w-40" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="admin-date-to" className="text-xs text-muted-foreground">Hasta</Label>
            <Input id="admin-date-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={(event) => setDateTo(event.target.value)} className="min-w-0 sm:w-40" />
          </div>
        </div>
      </FilterBar>
      {view === "list" ? (
        <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(candidate) => candidate.id}
        emptyTitle={candidates.length ? "Sin coincidencias" : "No hay candidatos"}
        emptyDescription={
          candidates.length
            ? "Ajusta la búsqueda o limpia los filtros."
            : "Los candidatos registrados aparecerán en esta bandeja."
        }
        />
      ) : (
        <CandidateBoard candidates={filtered} />
      )}
    </div>
  );
}

const boardColumns: {
  title: string;
  statuses: Enums<"candidate_status">[];
}[] = [
  {
    title: "Registro",
    statuses: ["nuevo", "perfil_incompleto", "documentos_enviados"],
  },
  { title: "Revisión", statuses: ["en_revision", "observado"] },
  { title: "Aprobación", statuses: ["aprobado", "activado"] },
  { title: "Incidencias", statuses: ["rechazado", "bloqueado"] },
];

function CandidateBoard({
  candidates,
}: {
  candidates: AdminCandidateListItem[];
}) {
  if (!candidates.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          No hay candidatos que coincidan con los filtros.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div className="grid min-w-[980px] grid-cols-4 gap-4">
        {boardColumns.map((column) => {
          const items = candidates.filter((candidate) =>
            column.statuses.includes(candidate.current_status),
          );

          return (
            <section key={column.title} className="rounded-2xl border bg-muted/35 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold">{column.title}</h3>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {items.length}
                </span>
              </div>
              <div className="space-y-3">
                {items.map((candidate) => {
                  const presentation =
                    candidateStatusPresentation[candidate.current_status];
                  return (
                    <Link
                      key={candidate.id}
                      href={`/admin/candidates/${candidate.id}`}
                      className="block rounded-xl border bg-card p-3 transition hover:-translate-y-px hover:border-primary/35 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-sm font-semibold">
                          {candidate.full_name}
                        </p>
                        <StatusBadge status={presentation.tone}>
                          {presentation.label}
                        </StatusBadge>
                      </div>
                      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" />
                        {candidate.city_name} · {candidate.fleet_name}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <FileCheck2 className="size-3" />
                        {candidate.approved_documents}/3 documentos aprobados
                      </p>
                    </Link>
                  );
                })}
                {!items.length && (
                  <p className="rounded-xl border border-dashed bg-card/50 p-4 text-center text-xs text-muted-foreground">
                    Sin candidatos
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
