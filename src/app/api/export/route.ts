import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { SESSION_COOKIE, readSession } from "~/auth/session";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { buildUserExport, userExportToMarkdown } from "~/export/userData";

/** Downloads the owner's own data as JSON (for tools) or Markdown (to read). */
export async function GET(request: Request) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(token, getServerEnv().sessionSecret);
  if (!session) return new NextResponse(null, { status: 401 });

  const now = new Date();
  const data = await buildUserExport(db(), session.memberId, now);
  const stamp = now.toISOString().slice(0, 10);
  const markdown = new URL(request.url).searchParams.get("format") === "md";
  const body = markdown ? userExportToMarkdown(data) : `${JSON.stringify(data, null, 2)}\n`;
  return new NextResponse(body, {
    headers: {
      "content-type": markdown ? "text/markdown; charset=utf-8" : "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="gosho-daily-${stamp}.${markdown ? "md" : "json"}"`,
      "cache-control": "no-store",
    },
  });
}
