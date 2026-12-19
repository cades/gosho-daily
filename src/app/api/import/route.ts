import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { SESSION_COOKIE, readSession } from "~/auth/session";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { UserExportFormatError, parseUserExport } from "~/export/format";
import { applyRestore, planRestore } from "~/export/restore";
import { originOf } from "~/origin";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Imports a downloaded file for the signed-in owner. With ?dryRun=1 it only
 * checks the file and says what would be imported.
 */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== originOf(request))
    return new NextResponse(null, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(token, getServerEnv().sessionSecret);
  if (!session) return new NextResponse(null, { status: 401 });

  const text = await request.text();
  if (text.length > MAX_BYTES)
    return NextResponse.json({ ok: false, issues: ["檔案太大了（上限 5 MB）"] }, { status: 413 });

  let data;
  try {
    data = parseUserExport(JSON.parse(text));
  } catch (error) {
    const issues =
      error instanceof UserExportFormatError ? error.issues : ["這不是 JSON 檔"];
    return NextResponse.json({ ok: false, issues }, { status: 400 });
  }

  const plan = await planRestore(db(), session.memberId, data, new Date());
  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  if (!dryRun) await applyRestore(getCloudflareContext().env.DB, plan);
  return NextResponse.json({ ok: true, imported: !dryRun, summary: plan.summary });
}
