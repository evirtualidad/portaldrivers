"use client";

import { ArrowRight, CalendarDays, MapPin, UserRound } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FilterBar } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { candidateStatusPresentation } from "@/features/candidate/presentation";
import type { SupervisorCandidate } from "@/features/supervisor/candidates/queries";
import type { Enums } from "@/types/database";

const candidateStatuses: Enums<"candidate_status">[] = [
  "nuevo",
  "perfil_incompleto",
  "documentos_enviados",
  "en_revision",
  "observado",
  "aprobado",
  "rechazado",
  "bloqueado",
  "activado",
];

export function SupervisorCandidateList({
  candidates,
  cities,
}: {
  candidates: SupervisorCandidate[];
  cities: { id: string; name: string }[];
}) {
  const [search, setSearch] = useState("");
  const [cityId, setCityId] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");

    return candidates.filter((candidate) => {
      const searchable = [
        candidate.full_name,
        candidate.dni,
        candidate.phone,
        candidate.email ?? "",
        candidate.license_number,
        candidate.vehicle_plate,
      ]
        .join(" ")
        .toLocaleLowerCase("es");
      const createdDate = candidate.created_at.slice(0, 10);

      return (
        (!term || searchable.includes(term)) &&
        (cityId === "all" || candidate.city_id === cityId) &&
        (status === "all" || candidate.current_status === status) &&
        (!dateFrom || createdDate >= dateFrom) &&
        (!dateTo || createdDate <= dateTo)
      );
    });
  }, [candidates, cityId, dateFrom, dateTo, search, status]);

  const activeFilterCount =
    Number(cityId !== "all") +
    Number(status !== "all") +
    Number(Boolean(dateFrom)) +
    Number(Boolean(dateTo));

  function clearFilters() {
    setCityId("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
  }

  const columns: DataTableColumn<SupervisorCandidate>[] = [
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
              href={`/supervisor/candidates/${candidate.id}`}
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
      id: "location",
      header: "Asignación",
      className: "hidden md:table-cell",
      cell: (candidate) => (
        <div>
          <p className="font-medium text-foreground">{candidate.fleet_name}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" />
            {candidate.city_name}
          </p>
        </div>
      ),
    },
    {
      id: "vehicle",
      header: "Vehículo",
      className: "hidden lg:table-cell",
      cell: (candidate) => (
        <div>
          <p className="font-medium text-foreground">{candidate.vehicle_plate}</p>
          <p className="text-xs text-muted-foreground">
            Lic. {candidate.license_number}
          </p>
        </div>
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
        return (
          <StatusBadge status={presentation.tone}>{presentation.label}</StatusBadge>
        );
      },
    },
    {
      id: "actions",
      header: <span className="sr-only">Abrir perfil</span>,
      className: "w-12 text-right",
      cell: (candidate) => (
        <Button asChild variant="ghost" size="icon">
          <Link href={`/supervisor/candidates/${candidate.id}`}>
            <ArrowRight className="size-4" />
            <span className="sr-only">Abrir perfil de {candidate.full_name}</span>
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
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
        onClear={clearFilters}
      >
        <Select value={cityId} onValueChange={setCityId}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Ciudad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las ciudades</SelectItem>
            {cities.map((city) => (
              <SelectItem key={city.id} value={city.id}>
                {city.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {candidateStatuses.map((candidateStatus) => (
              <SelectItem key={candidateStatus} value={candidateStatus}>
                {candidateStatusPresentation[candidateStatus].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
          <div className="space-y-1">
            <Label htmlFor="date-from" className="text-xs text-muted-foreground">
              Desde
            </Label>
            <Input
              id="date-from"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => setDateFrom(event.target.value)}
              className="min-w-0 sm:w-40"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="date-to" className="text-xs text-muted-foreground">
              Hasta
            </Label>
            <Input
              id="date-to"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => setDateTo(event.target.value)}
              className="min-w-0 sm:w-40"
            />
          </div>
        </div>
      </FilterBar>
      <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(candidate) => candidate.id}
        emptyTitle={candidates.length ? "Sin coincidencias" : "No hay candidatos asignados"}
        emptyDescription={
          candidates.length
            ? "Ajusta la búsqueda o limpia los filtros."
            : "Los candidatos aparecerán cuando se registren en una de tus flotas."
        }
      />
    </div>
  );
}
