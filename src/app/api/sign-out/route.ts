import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "~/auth/session";
import { originOf } from "~/origin";

export async function POST(request: Request) {
  const response = NextResponse.redirect(
    // Not straight back through Access, which would sign the owner in again.
    new URL("/login?method=key", originOf(request)),
    303,
  );
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
