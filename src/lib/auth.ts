import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE = "shg_admin";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const MIN_PASSWORD_LENGTH = 12;

/** The admin area stays locked for everyone until a strong ADMIN_PASSWORD is set. */
function adminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < MIN_PASSWORD_LENGTH) return null;
  return password;
}

export function isAdminConfigured(): boolean {
  return adminPassword() !== null;
}

function sign(password: string, expiresAt: number): string {
  return createHmac("sha256", password).update(`admin-session:${expiresAt}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export function checkPassword(candidate: unknown): boolean {
  const password = adminPassword();
  if (!password || typeof candidate !== "string") return false;
  return safeEqual(candidate, password);
}

/** Session tokens are signed with the password, so changing it signs everyone out. */
export function createSessionToken(now: number = Date.now()): string | null {
  const password = adminPassword();
  if (!password) return null;
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  return `${expiresAt}.${sign(password, expiresAt)}`;
}

export function verifySessionToken(token: string | undefined, now: number = Date.now()): boolean {
  const password = adminPassword();
  if (!password || !token) return false;
  const [expiresRaw, signature] = token.split(".");
  const expiresAt = Number(expiresRaw);
  if (!signature || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  return safeEqual(signature, sign(password, expiresAt));
}

export function isAdminRequest(request: NextRequest): boolean {
  return verifySessionToken(request.cookies.get(ADMIN_COOKIE)?.value);
}

/** Returns a 401 response when the caller is not a signed-in admin, otherwise null. */
export function requireAdmin(request: NextRequest): NextResponse | null {
  if (isAdminRequest(request)) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
