# Google sign-in for candidates

The application uses `/login` for candidates and `/staff/login` for
administrators and supervisors.

## Google Cloud

1. Create an OAuth client of type **Web application**.
2. Add the application origins, for example:
   - `http://localhost:3000`
   - `https://your-production-domain.com`
3. Add the Supabase callback as an authorized redirect URI:
   - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. Keep the Google client secret outside the repository.

## Supabase Auth

1. Open **Authentication > Providers > Google**.
2. Enable Google and add the Google Client ID and Client Secret.
3. Open **Authentication > URL Configuration**.
4. Set the production site URL.
5. Add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://your-production-domain.com/auth/callback`

The application exchanges the OAuth code in `/auth/callback`, checks the local
role and sends new candidates to `/candidate/register` to complete onboarding.
Staff accounts are rejected from this flow and must use `/staff/login`.
