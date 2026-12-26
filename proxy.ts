import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from "@/lib/server/staff";
import { refreshSession } from "@/lib/server/supabase";

/** Seconds until this session token runs out. The database checks its signature; this only reads the date. */
function secondsLeft(token: string | undefined) {
  try {
    return JSON.parse(Buffer.from(token!.split(".")[1], "base64url").toString()).exp - Date.now() / 1000;
  } catch {
    return 0;
  }
}

/** Renews a staff session shortly before it ends, so nobody is signed out in the middle of a shift. */
export async function proxy(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refresh || secondsLeft(request.cookies.get(ACCESS_COOKIE)?.value) > 120) return NextResponse.next();

  const session = await refreshSession(refresh);
  if (!session) return NextResponse.next();
  if (session === "rejected") {
    // Another tab may have renewed it a moment ago. Only the used-up cookie is dropped.
    const response = NextResponse.next();
    if (secondsLeft(request.cookies.get(ACCESS_COOKIE)?.value) <= 0) response.cookies.delete(REFRESH_COOKIE);
    return response;
  }
  // This request continues with the new session, and the browser keeps it for the next one.
  request.cookies.set(ACCESS_COOKIE, session.access);
  request.cookies.set(REFRESH_COOKIE, session.refresh);
  const response = NextResponse.next({ request: { headers: request.headers } });
  const secure = request.headers.get("x-forwarded-proto") === "https" || request.nextUrl.protocol === "https:";
  sessionCookies(session, secure).forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export const config = { matcher: ["/staff/:path*", "/admin/:path*"] };
