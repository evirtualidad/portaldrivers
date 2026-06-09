import { KeyRound } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";

export function ConfigurationRequired() {
  return (
    <EmptyState
      icon={KeyRound}
      title="Configura Supabase para continuar"
      description="Define NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY en .env.local. La clave service_role se usa únicamente en el servidor."
    />
  );
}
