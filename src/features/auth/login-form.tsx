"use client";

import { AlertCircle } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  initialLoginState,
  type LoginState,
} from "@/features/auth/action-state";
import { staffLoginAction } from "@/features/auth/actions";

export function LoginForm({
  next,
  portal,
}: {
  next?: string;
  portal: "admin" | "supervisor";
}) {
  const [state, formAction] = useActionState(staffLoginAction, initialLoginState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="portal" value={portal} />
      {next && <input type="hidden" name="next" value={next} />}
      {state.message && (
        <div
          className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          role="alert"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </div>
      )}
      <LoginField
        state={state}
        name="email"
        label="Correo electrónico"
        type="email"
        autoComplete="email"
        placeholder="personal@empresa.com"
      />
      <LoginField
        state={state}
        name="password"
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
      />
      <LoginButton />
    </form>
  );
}

function LoginField({
  state,
  name,
  label,
  ...props
}: {
  state: LoginState;
  name: "email" | "password";
  label: string;
} & React.ComponentProps<typeof Input>) {
  const error = state.fieldErrors?.[name]?.[0];

  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} required {...props} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function LoginButton() {
  const { pending } = useFormStatus();

  return (
    <Button className="w-full" disabled={pending}>
      {pending ? "Ingresando..." : "Iniciar sesión"}
    </Button>
  );
}
