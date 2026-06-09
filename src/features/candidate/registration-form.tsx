"use client";

import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { useActionState, useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { Stepper } from "@/components/forms/stepper";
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
import { registerCandidateAction } from "@/features/candidate/registration-actions";
import { cn } from "@/lib/utils";

export type RegistrationCity = { id: string; name: string };
export type RegistrationFleet = { id: string; name: string; city_ids: string[] };

const steps = [
  { id: "profile", label: "Perfil", description: "Identidad y contacto" },
  { id: "location", label: "Ubicación", description: "Ciudad y flota" },
  { id: "vehicle", label: "Vehículo", description: "Identidad y conducción" },
];
const fieldsByStep = [
  ["full_name", "phone"],
  ["city_id", "fleet_id"],
  ["dni", "license_number", "vehicle_plate", "vehicle_type"],
];

export function CandidateRegistrationForm({
  cities,
  fleets,
  email,
  defaultName,
}: {
  cities: RegistrationCity[];
  fleets: RegistrationFleet[];
  email: string;
  defaultName: string;
}) {
  const [step, setStep] = useState(0);
  const [cityId, setCityId] = useState("");
  const [fleetId, setFleetId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(
    async (previousState: CandidateActionState, formData: FormData) => {
      const result = await registerCandidateAction(previousState, formData);
      if (result.status === "error" && result.fieldErrors) {
        const invalidStep = fieldsByStep.findIndex((names) =>
          names.some((name) => result.fieldErrors?.[name]?.length),
        );
        if (invalidStep >= 0) setStep(invalidStep);
      }
      return result;
    },
    initialCandidateActionState,
  );
  const availableFleets = useMemo(
    () => fleets.filter((fleet) => fleet.city_ids.includes(cityId)),
    [cityId, fleets],
  );

  function advance() {
    const form = formRef.current;
    if (!form) return;

    for (const name of fieldsByStep[step]) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLElement && "reportValidity" in field) {
        const valid = (field as HTMLInputElement).reportValidity();
        if (!valid) return;
      }
    }
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-5 sm:space-y-7">
      <Stepper
        steps={steps}
        currentStep={step}
        className="rounded-2xl border bg-background/70 p-4 sm:p-5"
      />
      <CandidateActionFeedback state={state} />

      <section
        className={cn(
          "grid gap-5 rounded-2xl border bg-background/70 p-4 sm:grid-cols-2 sm:p-5",
          step !== 0 && "hidden",
        )}
      >
        <Field className="sm:col-span-2" label="Nombre completo" name="full_name" state={state}>
          <Input
            id="full_name"
            name="full_name"
            autoComplete="name"
            defaultValue={defaultName}
            maxLength={120}
            required
          />
        </Field>
        <Field label="Teléfono" name="phone" state={state}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} required />
        </Field>
        <div className="space-y-2">
          <Label htmlFor="verified_email">Correo verificado por Google</Label>
          <Input id="verified_email" value={email} disabled />
        </div>
      </section>

      <section
        className={cn(
          "grid gap-5 rounded-2xl border bg-background/70 p-4 sm:grid-cols-2 sm:p-5",
          step !== 1 && "hidden",
        )}
      >
        <div className="space-y-2">
          <Label>Ciudad</Label>
          <Select
            name="city_id"
            value={cityId}
            onValueChange={(value) => {
              setCityId(value);
              setFleetId("");
            }}
            required
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecciona una ciudad" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={city.id} value={city.id}>
                  {city.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <CandidateFieldError state={state} name="city_id" />
        </div>
        <div className="space-y-2">
          <Label>Flota</Label>
          <Select
            name="fleet_id"
            value={fleetId}
            onValueChange={setFleetId}
            disabled={!cityId}
            required
          >
            <SelectTrigger className="w-full">
              <SelectValue
                placeholder={cityId ? "Selecciona una flota" : "Selecciona una ciudad primero"}
              />
            </SelectTrigger>
            <SelectContent>
              {availableFleets.map((fleet) => (
                <SelectItem key={fleet.id} value={fleet.id}>
                  {fleet.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <CandidateFieldError state={state} name="fleet_id" />
        </div>
        <p className="rounded-2xl border bg-secondary/40 p-4 text-sm leading-6 text-muted-foreground sm:col-span-2">
          La ciudad y flota determinan qué equipo dará seguimiento a tu solicitud.
        </p>
      </section>

      <section
        className={cn(
          "grid gap-5 rounded-2xl border bg-background/70 p-4 sm:grid-cols-2 sm:p-5",
          step !== 2 && "hidden",
        )}
      >
        <Field label="DNI" name="dni" state={state}>
          <Input id="dni" name="dni" maxLength={30} required />
        </Field>
        <Field label="Número de licencia" name="license_number" state={state}>
          <Input id="license_number" name="license_number" maxLength={40} required />
        </Field>
        <Field label="Placa del vehículo" name="vehicle_plate" state={state}>
          <Input id="vehicle_plate" name="vehicle_plate" maxLength={20} required />
        </Field>
        <div className="space-y-2">
          <Label>Tipo de vehículo</Label>
          <Select name="vehicle_type" required>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecciona un tipo" />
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
      </section>

      <div className="sticky bottom-3 z-10 flex flex-col-reverse gap-3 rounded-2xl border bg-card/95 p-3 shadow-lg shadow-black/5 backdrop-blur sm:static sm:flex-row sm:justify-between sm:bg-background/70 sm:shadow-none">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          disabled={step === 0}
          className="h-11 rounded-xl"
        >
          <ArrowLeft className="size-4" />
          Anterior
        </Button>
        {step < steps.length - 1 ? (
          <Button
            type="button"
            onClick={advance}
            className="h-11 rounded-xl px-6"
          >
            Continuar
            <ArrowRight className="size-4" />
          </Button>
        ) : (
          <RegistrationSubmit />
        )}
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  state,
  className,
  children,
}: {
  label: string;
  name: string;
  state: CandidateActionState;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      <CandidateFieldError state={state} name={name} />
    </div>
  );
}

function RegistrationSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 rounded-xl px-6">
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {pending ? "Creando perfil..." : "Crear perfil"}
    </Button>
  );
}
