import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export type UserRole =
  | "STUDENT"
  | "RECRUITER"
  | "TPO"
  | "ALUMNI"
  | "COORDINATOR"
  | "SUPER_ADMIN";

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  departmentId: string | null;
  institutionId: string | null;
}

export const SESSION_COOKIE_NAME = "alumnex_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ??
    "alumnex-dev-secret-change-in-production-min-32-chars-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      fullName: typeof payload.fullName === "string" ? payload.fullName : "",
      role: payload.role as UserRole,
      departmentId:
        typeof payload.departmentId === "string" ? payload.departmentId : null,
      institutionId:
        typeof payload.institutionId === "string" ? payload.institutionId : null,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(response: NextResponse, payload: SessionPayload) {
  const token = await createSessionToken(payload);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function unauthorizedResponse(message = "Authentication required") {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenResponse(message = "You do not have permission to perform this action") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export async function requireApiAuth(): Promise<
  { session: SessionPayload; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { error: unauthorizedResponse() };
  }
  return { session };
}

export async function requireApiRole(
  allowedRoles: UserRole[]
): Promise<
  { session: SessionPayload; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const result = await requireApiAuth();
  if (result.error) return result;
  if (!allowedRoles.includes(result.session.role)) {
    return { error: forbiddenResponse() };
  }
  return result;
}
