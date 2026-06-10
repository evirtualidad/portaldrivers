# Despliegue de prueba en Vercel

## Antes de importar

Ejecuta localmente:

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

Aplica primero las migraciones indicadas en
`supabase/DEPLOYMENT.md`. El código y la base deben publicarse en ese orden.

## Variables de entorno

Configura estas variables para **Preview** y **Production**:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SITE_URL
GMAIL_USER
GMAIL_APP_PASSWORD
EMAIL_FROM_NAME
CRON_SECRET
```

En Preview, `NEXT_PUBLIC_SITE_URL` debe ser la URL estable que usarás para
probar OAuth. En Production, debe ser el dominio canónico con `https://`.

## Supabase Auth

En **Authentication > URL Configuration** agrega:

```text
https://TU-DOMINIO/auth/callback
```

Mantén también `http://localhost:3000/auth/callback` para desarrollo. Google
Cloud debe conservar como redirect autorizado el callback de Supabase:

```text
https://TU-PROJECT-REF.supabase.co/auth/v1/callback
```

## Correos

Configura una cuenta Gmail dedicada siguiendo
`supabase/NOTIFICATIONS_SETUP.md`. El envío se realiza desde Next.js y Vercel
ejecuta un reintento diario para mensajes pendientes. No necesitas desplegar
una Supabase Edge Function.

## Verificación posterior

1. Abre `/api/health` y confirma `status: "ok"`.
2. Prueba Google con un candidato nuevo y uno existente.
3. Prueba `/admin` y `/supervisor` con sus roles.
4. Comprueba que cada rol vuelve a su login correcto al cerrar sesión.
5. Carga, rechaza y vuelve a cargar un documento.
6. Resuelve una solicitud interna.
7. Comprueba un comentario de supervisor y el historial `/admin/audit`.
8. Revisa logs de Vercel y la cola `candidate_email_notifications`.

No publiques un entorno de prueba con datos reales sin revisar previamente
usuarios, documentos almacenados y destinatarios de correo.
