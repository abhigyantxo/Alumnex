import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "alumnex_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ??
    "alumnex-dev-secret-change-in-production-min-32-chars-2026";
  return new TextEncoder().encode(secret);
}

const ROLE_ROUTE_MAP: Record<string, string[]> = {
  "/dashboard/student": ["STUDENT"],
  "/dashboard/recruiter": ["RECRUITER"],
  "/dashboard/alumni": ["ALUMNI"],
  "/dashboard/tpo": ["TPO", "SUPER_ADMIN"],
  "/dashboard/coordinator": ["COORDINATOR", "TPO", "SUPER_ADMIN"],
  "/dashboard/admin": ["SUPER_ADMIN"],
};

const ROLE_HOME: Record<string, string> = {
  STUDENT: "/dashboard/student",
  RECRUITER: "/dashboard/recruiter",
  TPO: "/dashboard/tpo",
  ALUMNI: "/dashboard/alumni",
  COORDINATOR: "/dashboard/coordinator",
  SUPER_ADMIN: "/dashboard/admin",
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = typeof payload.role === "string" ? payload.role : "";

    if (pathname === "/dashboard") {
      return NextResponse.redirect(
        new URL(ROLE_HOME[role] ?? "/login", request.url)
      );
    }

    for (const [prefix, allowed] of Object.entries(ROLE_ROUTE_MAP)) {
      if (pathname.startsWith(prefix) && !allowed.includes(role)) {
        return NextResponse.redirect(
          new URL(ROLE_HOME[role] ?? "/login", request.url)
        );
      }
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
