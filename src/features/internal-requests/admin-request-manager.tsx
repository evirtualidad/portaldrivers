"use client";

import { Check, Clock3, Eye, X } from "lucide-react";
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
import { resolveInternalRequestAction } from "@/features/internal-requests/actions";
import {
  getInternalRequestTypeLabel,
  internalRequestStatusPresentation,
  internalRequestTypes,
} from "@/features/internal-requests/constants";
import type { InternalRequestListItem } from "@/features/internal-requests/queries";

export function AdminRequestManager({
  requests,
}: {
  requests: InternalRequestListItem[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("open");
  const [type, setType] = useState("all");

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es");
    return requests.filter(
      (request) =>
        (status === "all" ||
          (status === "open"
            ? ["pending", "in_review"].includes(request.current_status)
            : request.current_status === status)) &&
        (type === "all" || request.request_type === type) &&
        (!term ||
          request.candidate_name.toLocaleLowerCase("es").includes(term) ||
          request.requester_name.toLocaleLowerCase("es").includes(term)),
    );
  }, [requests, search, status, type]);

  const columns: DataTableColumn<InternalRequestListItem>[] = [
    {
      id: "request",
      header: "Solicitud",
      cell: (request) => (
        <div className="min-w-52">
          <p className="font-medium text-foreground">{request.candidate_name}</p>
          <p className="text-xs text-muted-foreground">
            {getInternalRequestTypeLabel(request.request_type)} · {request.requester_name}
          </p>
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
      id: "created",
      header: "Creada",
      className: "hidden lg:table-cell",
      cell: (request) =>
        new Intl.DateTimeFormat("es-HN", { dateStyle: "medium" }).format(
          new Date(request.created_at),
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
    {
      id: "actions",
      header: <span className="sr-only">Acciones</span>,
      className: "w-36 text-right",
      cell: (request) =>
        ["pending", "in_review"].includes(request.current_status) ? (
          <div className="flex justify-end gap-1">
            {request.current_status === "pending" && (
              <ResolveDialog request={request} status="in_review" />
            )}
            <ResolveDialog request={request} status="approved" />
            <ResolveDialog request={request} status="rejected" />
          </div>
        ) : null,
    },
  ];

  const activeFilterCount =
    Number(status !== "open") + Number(type !== "all");

  return (
    <div className="space-y-4">
      <FilterBar
        search={
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onClear={() => setSearch("")}
            placeholder="Buscar candidato o supervisor..."
          />
        }
        resultCount={filtered.length}
        activeFilterCount={activeFilterCount}
        onClear={() => {
          setStatus("open");
          setType("all");
        }}
      >
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Solicitudes abiertas</SelectItem>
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
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {internalRequestTypes.map((requestType) => (
              <SelectItem key={requestType.value} value={requestType.value}>
                {requestType.label}
              </SelectItem>
            ))}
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
            : "Las solicitudes de los supervisores aparecerán aquí."
        }
      />
    </div>
  );
}

function ResolveDialog({
  request,
  status,
}: {
  request: InternalRequestListItem;
  status: "in_review" | "approved" | "rejected";
}) {
  const config = {
    in_review: {
      icon: Eye,
      label: "Revisar",
      title: "Marcar en revisión",
      description: "Indica que la solicitud está siendo evaluada.",
      variant: "outline" as const,
    },
    approved: {
      icon: Check,
      label: "Aprobar",
      title: "Aprobar solicitud",
      description: "La operación solicitada se aplicará de forma inmediata.",
      variant: "default" as const,
    },
    rejected: {
      icon: X,
      label: "Rechazar",
      title: "Rechazar solicitud",
      description: "La solicitud se cerrará sin modificar al candidato.",
      variant: "destructive" as const,
    },
  }[status];
  const Icon = config.icon;

  return (
    <ActionDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label={`${config.label} solicitud`}>
          {status === "in_review" ? (
            <Clock3 className="size-4" />
          ) : (
            <Icon className="size-4" />
          )}
        </Button>
      }
      title={config.title}
      description={`${request.candidate_name}: ${config.description}`}
      action={resolveInternalRequestAction}
      submitLabel={config.label}
      submitVariant={config.variant}
    >
      {(state) => (
        <ResolutionFields
          state={state}
          request={request}
          status={status}
        />
      )}
    </ActionDialog>
  );
}

function ResolutionFields({
  state,
  request,
  status,
}: {
  state: AdminActionState;
  request: InternalRequestListItem;
  status: "in_review" | "approved" | "rejected";
}) {
  return (
    <>
      <input type="hidden" name="id" value={request.id} />
      <input type="hidden" name="status" value={status} />
      <div className="rounded-lg border bg-secondary/30 p-3 text-sm leading-6">
        <p className="font-medium text-foreground">
          {getInternalRequestTypeLabel(request.request_type)}
        </p>
        <p className="mt-1 text-muted-foreground">{request.description}</p>
      </div>
      {status !== "in_review" && (
        <div className="space-y-2">
          <Label htmlFor={`response-${request.id}-${status}`}>
            Respuesta administrativa
          </Label>
          <Textarea
            id={`response-${request.id}-${status}`}
            name="response"
            placeholder="Explica la decisión para el supervisor."
            maxLength={1000}
            required
          />
          <FieldError state={state} name="response" />
        </div>
      )}
    </>
  );
}
