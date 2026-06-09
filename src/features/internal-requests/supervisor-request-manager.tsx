"use client";

import { CalendarDays, Plus, UserRound } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FilterBar } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminActionState } from "@/features/admin/action-state";
import { ActionDialog } from "@/features/admin/components/action-dialog";
import { FieldError } from "@/features/admin/components/action-feedback";
import { createInternalRequestAction } from "@/features/internal-requests/actions";
import {
  getInternalRequestTypeLabel,
  internalRequestStatusPresentation,
  internalRequestTypes,
} from "@/features/internal-requests/constants";
import type { InternalRequestListItem } from "@/features/internal-requests/queries";
import type { SupervisorCandidate } from "@/features/supervisor/candidates/queries";
import type { Enums } from "@/types/database";

type CityOption = { id: string; name: string };
export type RequestFleetOption = { id: string; name: string; city_ids: string[] };

export function SupervisorRequestManager({
  requests,
  candidates,
  cities,
  fleets,
}: {
  requests: InternalRequestListItem[];
  candidates: SupervisorCandidate[];
  cities: CityOption[];
  fleets: RequestFleetOption[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    return requests.filter(
      (request) =>
        (status === "all" || request.current_status === status) &&
        (!term ||
          request.candidate_name.toLocaleLowerCase("es").includes(term) ||
          getInternalRequestTypeLabel(request.request_type)
            .toLocaleLowerCase("es")
            .includes(term)),
    );
  }, [requests, search, status]);

  const columns: DataTableColumn<InternalRequestListItem>[] = [
    {
      id: "candidate",
      header: "Candidato",
      cell: (request) => (
        <div className="flex min-w-48 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <UserRound className="size-4 text-primary" />
          </span>
          <div>
            <p className="font-medium text-foreground">{request.candidate_name}</p>
            <p className="text-xs text-muted-foreground">
              {getInternalRequestTypeLabel(request.request_type)}
            </p>
            <p className="mt-1 max-w-72 line-clamp-2 text-xs text-muted-foreground md:hidden">
              {request.admin_response ?? request.description}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "destination",
      header: "Destino",
      className: "hidden md:table-cell",
      cell: (request) =>
        request.target_fleet_name ? (
          <div>
            <p className="font-medium text-foreground">{request.target_fleet_name}</p>
            {request.target_city_name && (
              <p className="text-xs text-muted-foreground">
                {request.target_city_name}
              </p>
            )}
          </div>
        ) : (
          <span className="text-muted-foreground">No aplica</span>
        ),
    },
    {
      id: "response",
      header: "Detalle",
      className: "hidden xl:table-cell",
      cell: (request) => (
        <p className="max-w-72 line-clamp-2 text-muted-foreground">
          {request.admin_response ?? request.description}
        </p>
      ),
    },
    {
      id: "date",
      header: "Creada",
      className: "hidden lg:table-cell",
      cell: (request) => (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <CalendarDays className="size-3.5" />
          {formatDate(request.created_at)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (request) => {
        const presentation =
          internalRequestStatusPresentation[request.current_status];
        return (
          <StatusBadge status={presentation.tone}>{presentation.label}</StatusBadge>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <CreateRequestDialog
          candidates={candidates}
          cities={cities}
          fleets={fleets}
        />
      </div>
      <FilterBar
        search={
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onClear={() => setSearch("")}
            placeholder="Buscar candidato o tipo..."
          />
        }
        resultCount={filtered.length}
        activeFilterCount={status === "all" ? 0 : 1}
        onClear={() => setStatus("all")}
      >
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {Object.entries(internalRequestStatusPresentation).map(
              ([value, presentation]) => (
                <SelectItem key={value} value={value}>
                  {presentation.label}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </FilterBar>
      <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(request) => request.id}
        emptyTitle={requests.length ? "Sin coincidencias" : "No hay solicitudes"}
        emptyDescription={
          requests.length
            ? "Ajusta la búsqueda o limpia los filtros."
            : "Crea una solicitud para que el equipo administrativo la revise."
        }
      />
    </div>
  );
}

export function CreateRequestDialog({
  candidates,
  cities,
  fleets,
  fixedCandidate,
}: {
  candidates: SupervisorCandidate[];
  cities: CityOption[];
  fleets: RequestFleetOption[];
  fixedCandidate?: SupervisorCandidate;
}) {
  const availableCandidates = fixedCandidate ? [fixedCandidate] : candidates;
  return (
    <ActionDialog
      trigger={
        <Button disabled={availableCandidates.length === 0}>
          <Plus className="size-4" />
          Nueva solicitud
        </Button>
      }
      title="Nueva solicitud interna"
      description="El administrador revisará el motivo y el destino seleccionado."
      action={createInternalRequestAction}
      submitLabel="Enviar solicitud"
    >
      {(state) => (
        <CreateRequestFields
          state={state}
          candidates={availableCandidates}
          cities={cities}
          fleets={fleets}
          fixedCandidate={Boolean(fixedCandidate)}
        />
      )}
    </ActionDialog>
  );
}

function CreateRequestFields({
  state,
  candidates,
  cities,
  fleets,
  fixedCandidate,
}: {
  state: AdminActionState;
  candidates: SupervisorCandidate[];
  cities: CityOption[];
  fleets: RequestFleetOption[];
  fixedCandidate: boolean;
}) {
  const [candidateId, setCandidateId] = useState(candidates[0]?.id ?? "");
  const [requestType, setRequestType] =
    useState<Enums<"internal_request_type">>("special_review");
  const [cityId, setCityId] = useState("");
  const [cityFleetId, setCityFleetId] = useState("");
  const candidate = candidates.find((item) => item.id === candidateId);
  const cityFleets = fleets.filter((fleet) => fleet.city_ids.includes(cityId));

  function changeCandidate(value: string) {
    setCandidateId(value);
    setCityId("");
    setCityFleetId("");
    const nextCandidate = candidates.find((item) => item.id === value);
    if (requestType === "unblock" && nextCandidate?.current_status !== "bloqueado") {
      setRequestType("special_review");
    }
    if (requestType === "fleet_change" && !nextCandidate?.can_change_fleet) {
      setRequestType("special_review");
    }
  }

  return (
    <>
      {fixedCandidate ? (
        <input type="hidden" name="candidate_id" value={candidateId} />
      ) : (
        <div className="space-y-2">
          <Label>Candidato</Label>
          <Select name="candidate_id" value={candidateId} onValueChange={changeCandidate}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecciona un candidato" />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.full_name} · {item.fleet_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError state={state} name="candidate_id" />
        </div>
      )}
      <div className="space-y-2">
        <Label>Tipo de solicitud</Label>
        <Select
          name="request_type"
          value={requestType}
          onValueChange={(value) =>
            setRequestType(value as Enums<"internal_request_type">)
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {internalRequestTypes.map((type) => (
              <SelectItem
                key={type.value}
                value={type.value}
                disabled={
                  (type.value === "unblock" &&
                    candidate?.current_status !== "bloqueado") ||
                  (type.value === "fleet_change" && !candidate?.can_change_fleet)
                }
              >
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs leading-5 text-muted-foreground">
          {internalRequestTypes.find((type) => type.value === requestType)?.description}
        </p>
      </div>
      {requestType === "city_change" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Ciudad destino</Label>
            <Select
              name="target_city_id"
              value={cityId}
              onValueChange={(value) => {
                setCityId(value);
                setCityFleetId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una ciudad" />
              </SelectTrigger>
              <SelectContent>
                {cities
                  .filter((city) => city.id !== candidate?.city_id)
                  .map((city) => (
                    <SelectItem key={city.id} value={city.id}>
                      {city.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <FieldError state={state} name="target_city_id" />
          </div>
          <div className="space-y-2">
            <Label>Flota destino</Label>
            <Select
              name="target_fleet_id"
              value={cityFleetId}
              onValueChange={setCityFleetId}
              disabled={!cityId}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una flota" />
              </SelectTrigger>
              <SelectContent>
                {cityFleets.map((fleet) => (
                  <SelectItem key={fleet.id} value={fleet.id}>
                    {fleet.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError state={state} name="target_fleet_id" />
          </div>
        </div>
      )}
      {requestType === "fleet_change" && (
        <div className="space-y-2">
          <Label>Flota destino</Label>
          <Select name="target_fleet_id">
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecciona una flota" />
            </SelectTrigger>
            <SelectContent>
              {fleets
                .filter((fleet) => fleet.id !== candidate?.fleet_id)
                .map((fleet) => (
                  <SelectItem key={fleet.id} value={fleet.id}>
                    {fleet.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <FieldError state={state} name="target_fleet_id" />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="request-description">Motivo</Label>
        <Textarea
          id="request-description"
          name="description"
          placeholder="Describe el contexto y por qué debe aprobarse la solicitud."
          maxLength={1000}
          required
        />
        <FieldError state={state} name="description" />
      </div>
    </>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-HN", { dateStyle: "medium" }).format(
    new Date(value),
  );
}
