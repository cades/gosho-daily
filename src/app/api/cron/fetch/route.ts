import { NextResponse } from "next/server";
import { secretEquals } from "~/auth/secretEquals";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { fetchStep } from "~/official/fetch";

const USER_AGENT = "gosho-daily (a personal, self-hosted reading app)";

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

// The Cron Trigger in worker.ts calls this every minute, next to the tick,
// until the whole book has been fetched into this site's own database.
export async function POST(request: Request) {
  const { cronSecret } = getServerEnv();
  if (
    !cronSecret ||
    !secretEquals(request.headers.get("authorization"), `Bearer ${cronSecret}`)
  )
    return new NextResponse(null, { status: 401 });
  return NextResponse.json(await fetchStep(db(), fetchText, new Date()));
}
