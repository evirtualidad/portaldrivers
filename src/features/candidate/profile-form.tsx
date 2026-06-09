"use client";

import { LoaderCircle, LockKeyhole } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { FormSection } from "@/components/forms/form-section";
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
import {
  CandidateActionFeedback,
  CandidateFieldError,
} from "@/features/candidate/action-feedback";
import {
  initialCandidateActionState,
  type CandidateActionState,
} from "@/features/candidate/action-state";
import { vehicleTypes } from "@/features/candidate/constants";
import { updateCandidateProfileAction } from "@/features/candidate/profile-actions";

export type CandidateProfileValues = {
  full_name: string;
  email: string | null;
  phone: string;
  dni: string;
  license_number: string;
  vehicle_plate: string;
  vehicle_type: string;
  cityName: string;
  fleetName: string;
};

export function CandidateProfileForm({
  profile,
  locked,
}: {
  profile: CandidateProfileValues;
  locked: boolean;
}) {
  const [state, formAction] = useActionState(
    updateCandidateProfileAction,
    initialCandidateActionState,
  );

  return (
    <form action={formAction} className="space-y-6">
      {locked && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warning/10 p-4 text-sm text-warning">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" />
          Tus datos están protegidos en modo consulta. RR. HH. debe solicitar una
          corrección para habilitar su edición.
        </div>
      )}
      <CandidateActionFeedback state={state} />
      <fieldset disabled={locked} className="space-y-6">
        <FormSection
          title="Información personal"
          description="Datos de identidad y contacto asociados a tu solicitud."
          className="overflow-hidden rounded-[24px] candidate-surface"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <ProfileField label="Nombre completo" name="full_name" state={state}>
              <Input name="full_name" defaultValue={profile.full_name} maxLength={120} required />
            </ProfileField>
            <ProfileField label="Correo electrónico" name="email" state={state}>
              <Input value={profile.email ?? ""} disabled />
            </ProfileField>
            <ProfileField label="Teléfono" name="phone" state={state}>
              <Input name="phone" defaultValue={profile.phone} maxLength={30} required />
            </ProfileField>
            <ProfileField label="DNI" name="dni" state={state}>
              <Input name="dni" defaultValue={profile.dni} maxLength={30} required />
            </ProfileField>
          </div>
        </FormSection>
        <FormSection
          title="Asignación y vehículo"
          description="La ciudad y flota son informativas. Un cambio requiere revisión administrativa."
          className="overflow-hidden rounded-[24px] candidate-surface"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <ProfileField label="Ciudad" name="city" state={state}>
              <Input value={profile.cityName} disabled />
            </ProfileField>
            <ProfileField label="Flota" name="fleet" state={state}>
              <Input value={profile.fleetName} disabled />
            </ProfileField>
            <ProfileField label="Número de licencia" name="license_number" state={state}>
              <Input
                name="license_number"
                defaultValue={profile.license_number}
                maxLength={40}
                required
              />
            </ProfileField>
            <ProfileField label="Placa del vehículo" name="vehicle_plate" state={state}>
              <Input
                name="vehicle_plate"
                defaultValue={profile.vehicle_plate}
                maxLength={20}
                required
              />
            </ProfileField>
            <div className="space-y-2 sm:col-span-2">
              <Label>Tipo de vehículo</Label>
              <Select name="vehicle_type" defaultValue={profile.vehicle_type} required>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vehicleTypes.map((vehicle) => (
                    <SelectItem key={vehicle.value} value={vehicle.value}>
                      {vehicle.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <CandidateFieldError state={state} name="vehicle_type" />
            </div>
          </div>
        </FormSection>
        <div className="sticky bottom-24 flex justify-end rounded-2xl border bg-card/90 p-3 backdrop-blur-xl sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <ProfileSubmit />
        </div>
      </fieldset>
    </form>
  );
}

function ProfileField({
  label,
  name,
  state,
  children,
}: {
  label: string;
  name: string;
  state: CandidateActionState;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      <CandidateFieldError state={state} name={name} />
    </div>
  );
}

function ProfileSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button disabled={pending}>
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {pending ? "Guardando..." : "Guardar cambios"}
    </Button>
  );
}
