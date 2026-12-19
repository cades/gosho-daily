import { NextResponse } from "next/server";
import { verifyAction } from "~/actions/links";
import { stopEmail } from "~/actions/stopEmail";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { originOf } from "~/origin";

type Params = { params: Promise<{ token: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { token } = await params;
  const claims = await verifyAction(token, getServerEnv().actionSecret);
  if (claims?.action !== "stop-email")
    return new NextResponse(null, { status: 400 });
  await stopEmail(db(), claims.memberId);
  return new NextResponse(null, { status: 200 });
}

export async function GET(request: Request, { params }: Params) {
  const { token } = await params;
  return NextResponse.redirect(`${originOf(request)}/a/${token}`, 303);
}
