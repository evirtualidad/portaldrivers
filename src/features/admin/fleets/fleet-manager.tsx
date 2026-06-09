"use client";

import { Building2, Edit3, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { MultiSelect } from "@/components/forms/multi-select";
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
import type { AdminActionState } from "@/features/admin/action-state";
import { FieldError } from "@/features/admin/components/action-feedback";
import { ActionDialog } from "@/features/admin/components/action-dialog";
import { DeleteDialog } from "@/features/admin/components/delete-dialog";
import { ManagementHeader } from "@/features/admin/components/management-header";
import { createFleetAction, deleteFleetAction, updateFleetAction } from "@/features/admin/fleets/actions";
import type { Enums } from "@/types/database";

export type FleetOption = {
  id: string;
  name: string;
  status: Enums<"record_status">;
};

export type SupervisorOption = {
  id: string;
  full_name: string;
  status: Enums<"user_status">;
};

export type FleetListItem = {
  id: string;
  name: string;
  cityIds: string[];
  cityNames: string[];
  supervisor_id: string | null;
  supervisorName: string | null;
  status: Enums<"record_status">;
};

type FleetManagerProps = {
  fleets: FleetListItem[];
  cities: FleetOption[];
  supervisors: SupervisorOption[];
};

export function FleetManager({ fleets, cities, supervisors }: FleetManagerProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.toLocaleLowerCase("es");
    return fleets.filter(
      (fleet) =>
        fleet.name.toLocaleLowerCase("es").includes(term) ||
        fleet.cityNames.some((name) =>
          name.toLocaleLowerCase("es").includes(term),
        ) ||
        fleet.supervisorName?.toLocaleLowerCase("es").includes(term),
    );
  }, [fleets, search]);

  const columns: DataTableColumn<FleetListItem>[] = [
    {
      id: "fleet",
      header: "Flota",
      cell: (fleet) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <Building2 className="size-4 text-primary" />
          </span>
          <div>
            <p className="font-medium text-foreground">{fleet.name}</p>
            <p className="text-xs text-muted-foreground">
              {fleet.cityNames.join(", ")}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "supervisor",
      header: "Supervisor",
      className: "hidden md:table-cell",
      cell: (fleet) => fleet.supervisorName ?? "Sin asignar",
    },
    {
      id: "status",
      header: "Estado",
      cell: (fleet) => (
        <StatusBadge status={fleet.status === "active" ? "success" : "neutral"}>
          {fleet.status === "active" ? "Activa" : "Inactiva"}
        </StatusBadge>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Acciones</span>,
      className: "w-24 text-right",
      cell: (fleet) => (
        <div className="flex justify-end gap-1">
          <FleetDialog fleet={fleet} cities={cities} supervisors={supervisors} />
          <DeleteDialog
            id={fleet.id}
            name={fleet.name}
            entityLabel="flota"
            action={deleteFleetAction}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ManagementHeader
        title="Flotas"
        description="Gestiona flotas, ciudad operativa y supervisor responsable."
        action={<FleetDialog cities={cities} supervisors={supervisors} />}
      />
      <SearchInput
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onClear={() => setSearch("")}
        placeholder="Buscar flota, ciudad o supervisor..."
        className="max-w-sm"
      />
      <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(fleet) => fleet.id}
        emptyTitle={search ? "Sin coincidencias" : "No hay flotas"}
        emptyDescription={
          search
            ? "Prueba con otro término de búsqueda."
            : "Crea la primera flota para comenzar."
        }
      />
    </div>
  );
}

function FleetDialog({
  fleet,
  cities,
  supervisors,
}: {
  fleet?: FleetListItem;
  cities: FleetOption[];
  supervisors: SupervisorOption[];
}) {
  const isEditing = Boolean(fleet);
  const hasActiveCities = cities.some((city) => city.status === "active");

  return (
    <ActionDialog
      trigger={
        isEditing ? (
          <Button variant="ghost" size="icon" aria-label={`Editar ${fleet?.name}`}>
            <Edit3 className="size-4" />
          </Button>
        ) : (
          <Button disabled={!hasActiveCities}>
            <Plus className="size-4" />
            Nueva flota
          </Button>
        )
      }
      title={isEditing ? "Editar flota" : "Nueva flota"}
      description={
        !hasActiveCities
          ? "Primero debes crear una ciudad."
          : "Asigna una o más ciudades y, opcionalmente, un supervisor activo."
      }
      action={isEditing ? updateFleetAction : createFleetAction}
      submitLabel={isEditing ? "Guardar cambios" : "Crear flota"}
    >
      {(state) => (
        <FleetFields
          state={state}
          fleet={fleet}
          cities={cities}
          supervisors={supervisors}
        />
      )}
    </ActionDialog>
  );
}

function FleetFields({
  state,
  fleet,
  cities,
  supervisors,
}: {
  state: AdminActionState;
  fleet?: FleetListItem;
  cities: FleetOption[];
  supervisors: SupervisorOption[];
}) {
  return (
    <>
      {fleet && <input type="hidden" name="id" value={fleet.id} />}
      <div className="space-y-2">
        <Label htmlFor={`fleet-name-${fleet?.id ?? "new"}`}>Nombre</Label>
        <Input
          id={`fleet-name-${fleet?.id ?? "new"}`}
          name="name"
          defaultValue={fleet?.name}
          placeholder="Ej. Flota Centro"
          maxLength={100}
          required
        />
        <FieldError state={state} name="name" />
      </div>
      <div className="space-y-2">
        <Label>Ciudades operativas</Label>
        <MultiSelect
          name="city_ids"
          defaultValues={fleet?.cityIds}
          options={cities.map((city) => ({
            value: city.id,
            label: city.name,
            disabled:
              city.status !== "active" && !fleet?.cityIds.includes(city.id),
          }))}
        />
        <FieldError state={state} name="city_ids" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Estado</Label>
          <Select name="status" defaultValue={fleet?.status ?? "active"}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="inactive">Inactiva</SelectItem>
            </SelectContent>
          </Select>
          <FieldError state={state} name="status" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Supervisor</Label>
        <Select
          name="supervisor_id"
          defaultValue={fleet?.supervisor_id ?? "unassigned"}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unassigned">Sin asignar</SelectItem>
            {supervisors.map((supervisor) => (
              <SelectItem
                key={supervisor.id}
                value={supervisor.id}
                disabled={
                  supervisor.status !== "active" &&
                  supervisor.id !== fleet?.supervisor_id
                }
              >
                {supervisor.full_name}
                {supervisor.status !== "active" ? " (Inactivo)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError state={state} name="supervisor_id" />
      </div>
    </>
  );
}
