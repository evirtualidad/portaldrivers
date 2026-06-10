# Correos de candidatos con Gmail

El proyecto envía los correos mediante una cuenta Gmail dedicada y conserva
cada mensaje en la cola privada `candidate_email_notifications`.

Los cambios se envían inmediatamente. Si Gmail falla temporalmente, la
operación del candidato se conserva y el correo queda pendiente para otro
intento. Vercel ejecuta además un reintento diario.

## 1. Crear una cuenta dedicada

Usa una cuenta exclusiva para el sistema, por ejemplo:

```text
drivercrm.notificaciones@gmail.com
```

No uses una cuenta personal ni compartas su contraseña normal.

## 2. Crear la contraseña de aplicación

1. Inicia sesión en la cuenta Gmail.
2. Abre **Cuenta de Google > Seguridad**.
3. Activa **Verificación en dos pasos**.
4. Abre **Contraseñas de aplicaciones**.
5. Crea una contraseña para `Driver CRM`.
6. Guarda los 16 caracteres generados.

La aplicación elimina automáticamente los espacios con los que Google muestra
la contraseña. Si no aparece la opción, revisa que la verificación en dos
pasos esté activa y que la cuenta no use Protección Avanzada.

## 3. Configurar Vercel

En **Project > Settings > Environment Variables**, agrega para Production y
Preview:

```text
GMAIL_USER=drivercrm.notificaciones@gmail.com
GMAIL_APP_PASSWORD=abcdefghijklmnop
EMAIL_FROM_NAME=Driver CRM
CRON_SECRET=una-cadena-aleatoria-de-al-menos-32-caracteres
NEXT_PUBLIC_SITE_URL=https://tu-proyecto.vercel.app
```

`EMAIL_REPLY_TO` es opcional. Si no se define, las respuestas llegarán a
`GMAIL_USER`.

Después de guardar las variables, realiza un nuevo despliegue. Nunca agregues
la contraseña de aplicación al repositorio ni a variables `NEXT_PUBLIC_*`.

## 4. Base de datos

Ejecuta las migraciones indicadas en `supabase/DEPLOYMENT.md`, incluida:

```text
202606090004_candidate_email_updates.sql
```

No necesitas desplegar Supabase Edge Functions ni configurar `pg_cron`.

## 5. Verificar

1. Abre `/api/health` y confirma `"emailConfigured": true`.
2. Cambia el estado de un candidato desde Admin.
3. Rechaza un documento y vuelve a cargarlo desde Candidate.
4. Confirma que el mensaje llegó al correo real del candidato.
5. Revisa los logs de Vercel si el mensaje queda pendiente.

El cron de Vercel llama una vez al día a:

```text
/api/cron/candidate-emails
```

Vercel enviará `CRON_SECRET` como autorización. La ruta rechaza peticiones que
no incluyan el secreto correcto.

## Monitoreo

```sql
select
  notification_type,
  recipient_email,
  subject,
  status,
  attempts,
  last_error,
  created_at,
  sent_at
from public.candidate_email_notifications
order by created_at desc
limit 50;
```

Estados:

- `sent`: Gmail aceptó el mensaje.
- `pending`: espera un nuevo intento.
- `processing`: un worker lo está enviando.
- `failed`: agotó cinco intentos.

## Límites

Gmail no es un servicio transaccional masivo. Esta configuración es adecuada
para un volumen pequeño de reclutamiento. Evita campañas, mensajes masivos y
contenido repetitivo no solicitado. Si el volumen crece, será necesario migrar
a un proveedor transaccional con dominio verificado.
