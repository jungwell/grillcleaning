import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";

const LOGIN_PATH = "/admin/login";

/** Sends anyone who is not signed in to the admin login page. API routes check access themselves. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = isAdminRequest(request);

  if (pathname === LOGIN_PATH) {
    return signedIn ? NextResponse.redirect(new URL("/admin", request.url)) : NextResponse.next();
  }
  if (!signedIn) {
    return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
