import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];
const PUBLIC_PATHS = ["/sign-in", "/student/sign-in", "/forbidden", "/design"];

function storageOrigin(): string {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint) return "";
  try {
    return new URL(endpoint).origin;
  } catch {
    return "";
  }
}

function contentSecurityPolicy(nonce: string): string {
  const origin = storageOrigin();
  const storageDirective = origin ? ` ${origin}` : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${storageDirective}`,
    `frame-src 'self'${storageDirective}`,
    `connect-src 'self'${storageDirective}`,
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

function applySecurityHeaders(response: NextResponse, nonce: string): NextResponse {
  response.headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

/**
 * Optimistic gate only: the presence of the session cookie. Real authentication and
 * authorization always happen on the server layout and in each server action (BR-032).
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
  let nonceBinary = "";
  for (const byte of nonceBytes) nonceBinary += String.fromCharCode(byte);
  const nonce = btoa(nonceBinary);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  if (!hasSession && !isPublic) {
    // Student pages use the student sign-in page; staff pages use the staff one (DC-013).
    const isStudentPath = pathname === "/my" || pathname.startsWith("/my/");
    const url = new URL(isStudentPath ? "/student/sign-in" : "/sign-in", request.url);
    const callback = `${pathname}${search}`;
    url.searchParams.set("callbackUrl", callback.startsWith("/") ? callback : "/");
    return applySecurityHeaders(NextResponse.redirect(url), nonce);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("x-nonce", nonce);

  return applySecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }), nonce);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|brand|.*\\..*).*)"],
};
