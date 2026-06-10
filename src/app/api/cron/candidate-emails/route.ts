import { NextRequest, NextResponse } from "next/server";

import { getCronSecret } from "@/config/env";
import { processCandidateEmailQueueSafely } from "@/lib/email/process-candidate-email-queue";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const cronSecret = getCronSecret();
  if (
    !cronSecret ||
    request.headers.get("authorization") !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const result = await processCandidateEmailQueueSafely(10);

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
