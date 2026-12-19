import { NextResponse } from "next/server";
import { secretEquals } from "~/auth/secretEquals";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { outboxReply, telegramReply } from "~/telegram/reply";
import { handleTelegramUpdate } from "~/telegram/webhook";

export async function POST(request: Request) {
  const { telegram, dev } = getServerEnv();
  if (
    !telegram ||
    !secretEquals(
      request.headers.get("x-telegram-bot-api-secret-token"),
      telegram.webhookSecret,
    )
  )
    return new NextResponse(null, { status: 401 });

  try {
    const update: unknown = await request.json();
    await handleTelegramUpdate(
      {
        client: db(),
        reply: dev.outbox ? outboxReply() : telegramReply(telegram.botToken),
        now: new Date(),
      },
      update,
    );
  } catch (error) {
    console.error(
      "telegram webhook failed:",
      error instanceof Error ? error.name : "unknown error",
    );
  }
  return new NextResponse(null, { status: 200 });
}
