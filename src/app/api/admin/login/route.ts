import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  checkPassword,
  createSessionToken,
  isAdminConfigured,
} from "@/lib/auth";
import { logActivity } from "@/lib/logger";

const FAILED_LOGIN_DELAY_MS = 750;

export async function POST(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin sign-in is not set up yet." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const token = checkPassword(body?.password) ? createSessionToken() : null;

  if (!token) {
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown";
    try {
      await logActivity("admin_login_failed", "system", null, "Wrong admin password", ip);
    } catch (logErr) {
      console.error("[API] Failed-login log failed:", logErr);
    }
    await new Promise((resolve) => setTimeout(resolve, FAILED_LOGIN_DELAY_MS));
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
