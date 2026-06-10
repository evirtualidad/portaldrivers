# Despliegue de base de datos

## Proyecto nuevo

1. Abre **Supabase > SQL Editor**.
2. Ejecuta `supabase/schema.sql`.
3. Ejecuta, en orden, los archivos de `supabase/migrations`:

   ```text
   202606090001_security_integrity_hardening.sql
   202606090002_admin_atomic_management.sql
   202606090003_candidate_comments.sql
   202606090004_candidate_email_updates.sql
   ```

4. Confirma que el bucket privado `candidate-documents` existe.
5. Verifica las políticas RLS en **Database > Policies**.

## Proyecto existente

No vuelvas a ejecutar el esquema base. Ejecuta únicamente las migraciones que
todavía no se hayan aplicado, respetando el orden del nombre.

## Comprobaciones mínimas

Después de migrar:

1. Un candidato solo puede leer y editar su propio expediente mientras esté
   habilitado para corregirlo.
2. Un supervisor solo puede leer candidatos y comentarios de sus flotas.
3. Un administrador puede gestionar expedientes y leer auditoría.
4. `candidate_comments` no permite inserciones directas; se escriben mediante
   `add_candidate_comment`.
5. Las operaciones de ciudades, flotas, perfil y documentos usan RPC
   transaccionales y registran auditoría.

La clave de servicio no debe usarse en SQL del cliente, políticas, variables
públicas ni archivos versionados.
