import { Brand } from "@/components/shared/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/features/auth/login-form";

type StaffPortal = "admin" | "supervisor";

export function StaffPortalLogin({
  portal,
  next,
}: {
  portal: StaffPortal;
  next?: string;
}) {
  const isAdmin = portal === "admin";

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.7fr)]">
      <section className="hidden border-r bg-card p-10 lg:flex lg:flex-col lg:justify-between">
        <Brand href={isAdmin ? "/admin" : "/supervisor"} />
        <div className="max-w-lg">
          <p className="text-3xl font-semibold tracking-tight">
            {isAdmin
              ? "Control central del proceso de reclutamiento."
              : "Seguimiento directo de los candidatos de tu flota."}
          </p>
          <p className="mt-4 text-muted-foreground">
            Acceso privado y exclusivo para{" "}
            {isAdmin ? "administradores" : "supervisores"} autorizados.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">
              Acceso {isAdmin ? "administrativo" : "del supervisor"}
            </CardTitle>
            <CardDescription>
              Ingresa con las credenciales asignadas por la organización.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm portal={portal} next={next} />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
