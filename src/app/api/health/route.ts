import { NextResponse } from "next/server";

import { hasGmailEnv, hasSupabaseEnv } from "@/config/env";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      databaseConfigured: hasSupabaseEnv(),
      emailConfigured: hasGmailEnv(),
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
