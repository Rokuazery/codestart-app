import { NextResponse } from "next/server";
import { expiredSessionCookie } from "@/lib/contest/session";

export function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/", request.url));
  const cookie = expiredSessionCookie();
  response.cookies.set(cookie.name, "", cookie.options);
  return response;
}
