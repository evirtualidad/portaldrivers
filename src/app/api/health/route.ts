import { NextResponse } from "next/server";

import { hasSupabaseEnv } from "@/config/env";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      databaseConfigured: hasSupabaseEnv(),
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
