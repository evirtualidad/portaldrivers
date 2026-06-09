"use client";

import { Edit3, MapPin, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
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
import { createCityAction, deleteCityAction, updateCityAction } from "@/features/admin/cities/actions";
import { ActionDialog } from "@/features/admin/components/action-dialog";
import { DeleteDialog } from "@/features/admin/components/delete-dialog";
import { FieldError } from "@/features/admin/components/action-feedback";
import { ManagementHeader } from "@/features/admin/components/management-header";
import type { AdminActionState } from "@/features/admin/action-state";
import type { Enums } from "@/types/database";

export type CityListItem = {
  id: string;
  name: string;
  status: Enums<"record_status">;
  created_at: string;
  fleetCount: number;
};

export function CityManager({ cities }: { cities: CityListItem[] }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      cities.filter((city) =>
        city.name.toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")),
      ),
    [cities, search],
  );

  const columns: DataTableColumn<CityListItem>[] = [
    {
      id: "name",
      header: "Ciudad",
      cell: (city) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <MapPin className="size-4 text-primary" />
          </span>
          <div>
            <p className="font-medium text-foreground">{city.name}</p>
            <p className="text-xs text-muted-foreground">{city.fleetCount} flotas</p>
          </div>
        </div>
      ),
    },
    {
      id: "status",
      header: "Estado",
      cell: (city) => (
        <StatusBadge status={city.status === "active" ? "success" : "neutral"}>
          {city.status === "active" ? "Activa" : "Inactiva"}
        </StatusBadge>
      ),
    },
    {
      id: "created",
      header: "Creada",
      className: "hidden md:table-cell",
      cell: (city) =>
        new Intl.DateTimeFormat("es-HN", { dateStyle: "medium" }).format(
          new Date(city.created_at),
        ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Acciones</span>,
      className: "w-24 text-right",
      cell: (city) => (
        <div className="flex justify-end gap-1">
          <CityDialog city={city} />
          <DeleteDialog
            id={city.id}
            name={city.name}
            entityLabel="ciudad"
            action={deleteCityAction}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ManagementHeader
        title="Ciudades"
        description="Administra las ciudades disponibles para candidatos y flotas."
        action={<CityDialog />}
      />
      <SearchInput
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onClear={() => setSearch("")}
        placeholder="Buscar ciudad..."
        className="max-w-sm"
      />
      <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(city) => city.id}
        emptyTitle={search ? "Sin coincidencias" : "No hay ciudades"}
        emptyDescription={
          search
            ? "Prueba con otro término de búsqueda."
            : "Crea la primera ciudad para comenzar."
        }
      />
    </div>
  );
}

function CityDialog({ city }: { city?: CityListItem }) {
  const isEditing = Boolean(city);
  const action = isEditing ? updateCityAction : createCityAction;

  return (
    <ActionDialog
      trigger={
        isEditing ? (
          <Button variant="ghost" size="icon" aria-label={`Editar ${city?.name}`}>
            <Edit3 className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Nueva ciudad
          </Button>
        )
      }
      title={isEditing ? "Editar ciudad" : "Nueva ciudad"}
      description="El nombre debe ser único dentro del sistema."
      action={action}
      submitLabel={isEditing ? "Guardar cambios" : "Crear ciudad"}
    >
      {(state) => <CityFields state={state} city={city} />}
    </ActionDialog>
  );
}

function CityFields({
  state,
  city,
}: {
  state: AdminActionState;
  city?: CityListItem;
}) {
  return (
    <>
      {city && <input type="hidden" name="id" value={city.id} />}
      <div className="space-y-2">
        <Label htmlFor={`city-name-${city?.id ?? "new"}`}>Nombre</Label>
        <Input
          id={`city-name-${city?.id ?? "new"}`}
          name="name"
          defaultValue={city?.name}
          placeholder="Ej. Tegucigalpa"
          maxLength={80}
          required
        />
        <FieldError state={state} name="name" />
      </div>
      <div className="space-y-2">
        <Label>Estado</Label>
        <Select name="status" defaultValue={city?.status ?? "active"}>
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
    </>
  );
}
