import { NextResponse } from "next/server";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { lineApi } from "~/line/api";
import { lineReply, outboxLineReply } from "~/line/reply";
import { validLineSignature } from "~/line/signature";
import { handleLineWebhook } from "~/line/webhook";

export async function POST(request: Request) {
  const { line, dev } = getServerEnv();
  const body = await request.text();
  if (
    !line ||
    !validLineSignature(body, line.channelSecret, request.headers.get("x-line-signature"))
  )
    return new NextResponse(null, { status: 401 });

  try {
    const api = lineApi(line.accessToken);
    await handleLineWebhook(
      {
        client: db(),
        reply: dev.outbox ? outboxLineReply() : lineReply(api),
        displayName: (userId) => api.displayName(userId),
        now: new Date(),
      },
      JSON.parse(body),
    );
  } catch (error) {
    console.error(
      "line webhook failed:",
      error instanceof Error ? error.name : "unknown error",
    );
  }
  // LINE retries anything but 200, and a retry would act twice.
  return new NextResponse(null, { status: 200 });
}
