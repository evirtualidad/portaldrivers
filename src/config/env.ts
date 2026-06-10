export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return { url, anonKey };
}

export function hasSupabaseEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getSupabaseAdminEnv() {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY.");
  }

  return { url, serviceRoleKey };
}

export function hasSupabaseAdminEnv() {
  return hasSupabaseEnv() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelUrl = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL
  )?.trim();
  const url =
    configuredUrl ||
    (vercelUrl
      ? vercelUrl.startsWith("http")
        ? vercelUrl
        : `https://${vercelUrl}`
      : "http://localhost:3000");

  return url.replace(/\/+$/, "");
}

export function getGmailEnv() {
  const user = process.env.GMAIL_USER?.trim().toLowerCase();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const fromName =
    process.env.EMAIL_FROM_NAME?.replace(/[\r\n]+/g, " ").trim() ||
    "Driver CRM";
  const replyTo = process.env.EMAIL_REPLY_TO?.trim();

  if (!user || !appPassword) return null;

  if (!user.endsWith("@gmail.com")) {
    console.error("GMAIL_USER debe ser una dirección @gmail.com.");
    return null;
  }

  if (appPassword.length !== 16) {
    console.error(
      "GMAIL_APP_PASSWORD debe ser una contraseña de aplicación de 16 caracteres.",
    );
    return null;
  }

  return {
    appPassword,
    from: { name: fromName, address: user },
    replyTo,
    user,
  };
}

export function hasGmailEnv() {
  return Boolean(getGmailEnv());
}

export function getCronSecret() {
  const secret = process.env.CRON_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}
