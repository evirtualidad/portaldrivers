# Candidate email notifications

The database writes status changes and document observations to
`public.candidate_email_notifications`. The table is private and can only be
processed with the Supabase service role.

## Deploy the processor

1. Create and verify a sending domain in Resend.
2. Add Edge Function secrets:

   ```bash
   supabase secrets set RESEND_API_KEY=re_xxxxxxxxx
   supabase secrets set "NOTIFICATION_FROM_EMAIL=Reclutamiento <notificaciones@updates.example.com>"
   supabase secrets set APP_URL=https://your-production-domain.com
   ```

3. Deploy:

   ```bash
   supabase functions deploy send-candidate-notifications
   ```

## Schedule delivery

Invoke the function every minute with Supabase Cron and `pg_net`. Store the
project URL and service role key in Supabase Vault, then schedule an HTTP POST
to:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-candidate-notifications
```

Send the service role key as `Authorization: Bearer ...`. Never place that key
in a public table, browser variable, or repository file.
