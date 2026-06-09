"use client";

import { Edit3, Plus, UserRound } from "lucide-react";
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
import type { AdminActionState } from "@/features/admin/action-state";
import { FieldError } from "@/features/admin/components/action-feedback";
import { ActionDialog } from "@/features/admin/components/action-dialog";
import { DeleteDialog } from "@/features/admin/components/delete-dialog";
import { ManagementHeader } from "@/features/admin/components/management-header";
import {
  createSupervisorAction,
  deleteSupervisorAction,
  updateSupervisorAction,
} from "@/features/admin/supervisors/actions";
import type { Enums } from "@/types/database";

export type SupervisorListItem = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: Enums<"user_status">;
  fleetCount: number;
};

export function SupervisorManager({
  supervisors,
}: {
  supervisors: SupervisorListItem[];
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.toLocaleLowerCase("es");
    return supervisors.filter(
      (supervisor) =>
        supervisor.full_name.toLocaleLowerCase("es").includes(term) ||
        supervisor.email.toLocaleLowerCase("es").includes(term) ||
        supervisor.phone?.includes(term),
    );
  }, [search, supervisors]);

  const columns: DataTableColumn<SupervisorListItem>[] = [
    {
      id: "supervisor",
      header: "Supervisor",
      cell: (supervisor) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-background">
            <UserRound className="size-4 text-primary" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {supervisor.full_name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {supervisor.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "phone",
      header: "Teléfono",
      className: "hidden lg:table-cell",
      cell: (supervisor) => supervisor.phone ?? "Sin teléfono",
    },
    {
      id: "fleets",
      header: "Flotas",
      className: "hidden md:table-cell",
      cell: (supervisor) => supervisor.fleetCount,
    },
    {
      id: "status",
      header: "Estado",
      cell: (supervisor) => (
        <StatusBadge status={statusVariant[supervisor.status]}>
          {statusLabel[supervisor.status]}
        </StatusBadge>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Acciones</span>,
      className: "w-24 text-right",
      cell: (supervisor) => (
        <div className="flex justify-end gap-1">
          <SupervisorDialog supervisor={supervisor} />
          <DeleteDialog
            id={supervisor.id}
            name={supervisor.full_name}
            entityLabel="supervisor"
            action={deleteSupervisorAction}
            mode="deactivate"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <ManagementHeader
        title="Supervisores"
        description="Crea cuentas de supervisión y controla su acceso al sistema."
        action={<SupervisorDialog />}
      />
      <SearchInput
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onClear={() => setSearch("")}
        placeholder="Buscar nombre, correo o teléfono..."
        className="max-w-sm"
      />
      <DataTable
        columns={columns}
        data={filtered}
        getRowKey={(supervisor) => supervisor.id}
        emptyTitle={search ? "Sin coincidencias" : "No hay supervisores"}
        emptyDescription={
          search
            ? "Prueba con otro término de búsqueda."
            : "Crea la primera cuenta de supervisor."
        }
      />
    </div>
  );
}

const statusLabel: Record<SupervisorListItem["status"], string> = {
  pending: "Pendiente",
  active: "Activo",
  inactive: "Inactivo",
  blocked: "Bloqueado",
};

const statusVariant: Record<
  SupervisorListItem["status"],
  "pending" | "success" | "neutral" | "blocked"
> = {
  pending: "pending",
  active: "success",
  inactive: "neutral",
  blocked: "blocked",
};

function SupervisorDialog({
  supervisor,
}: {
  supervisor?: SupervisorListItem;
}) {
  const isEditing = Boolean(supervisor);

  return (
    <ActionDialog
      trigger={
        isEditing ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Editar ${supervisor?.full_name}`}
          >
            <Edit3 className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Nuevo supervisor
          </Button>
        )
      }
      title={isEditing ? "Editar supervisor" : "Nuevo supervisor"}
      description={
        isEditing
          ? "Actualiza el perfil y estado de acceso."
          : "Se creará una cuenta confirmada en Supabase Auth."
      }
      action={isEditing ? updateSupervisorAction : createSupervisorAction}
      submitLabel={isEditing ? "Guardar cambios" : "Crear supervisor"}
    >
      {(state) => (
        <SupervisorFields state={state} supervisor={supervisor} />
      )}
    </ActionDialog>
  );
}

function SupervisorFields({
  state,
  supervisor,
}: {
  state: AdminActionState;
  supervisor?: SupervisorListItem;
}) {
  return (
    <>
      {supervisor && <input type="hidden" name="id" value={supervisor.id} />}
      <div className="space-y-2">
        <Label htmlFor={`supervisor-name-${supervisor?.id ?? "new"}`}>
          Nombre completo
        </Label>
        <Input
          id={`supervisor-name-${supervisor?.id ?? "new"}`}
          name="full_name"
          defaultValue={supervisor?.full_name}
          maxLength={120}
          required
        />
        <FieldError state={state} name="full_name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`supervisor-email-${supervisor?.id ?? "new"}`}>
            Correo
          </Label>
          <Input
            id={`supervisor-email-${supervisor?.id ?? "new"}`}
            name="email"
            type="email"
            defaultValue={supervisor?.email}
            disabled={Boolean(supervisor)}
            required={!supervisor}
          />
          <FieldError state={state} name="email" />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`supervisor-phone-${supervisor?.id ?? "new"}`}>
            Teléfono
          </Label>
          <Input
            id={`supervisor-phone-${supervisor?.id ?? "new"}`}
            name="phone"
            type="tel"
            defaultValue={supervisor?.phone ?? ""}
            maxLength={30}
          />
          <FieldError state={state} name="phone" />
        </div>
      </div>
      {!supervisor && (
        <div className="space-y-2">
          <Label htmlFor="supervisor-password-new">Contraseña temporal</Label>
          <Input
            id="supervisor-password-new"
            name="password"
            type="password"
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
          <FieldError state={state} name="password" />
        </div>
      )}
      <div className="space-y-2">
        <Label>Estado</Label>
        <Select name="status" defaultValue={supervisor?.status ?? "active"}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Activo</SelectItem>
            <SelectItem value="inactive">Inactivo</SelectItem>
            <SelectItem value="blocked">Bloqueado</SelectItem>
          </SelectContent>
        </Select>
        <FieldError state={state} name="status" />
      </div>
    </>
  );
}
