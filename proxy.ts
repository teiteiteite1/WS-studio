import { NextResponse, type NextRequest } from "next/server";

const CLOSED_PATHS = ["/analytics", "/brief", "/learn"];
const CLOSED_APIS = ["/api/stats", "/api/track", "/api/brief"];

function isClosed(pathname: string) {
  return [...CLOSED_PATHS, ...CLOSED_APIS].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function proxy(request: NextRequest) {
  if (!isClosed(request.nextUrl.pathname)) return NextResponse.next();

  return new NextResponse("This WS studio tool has been closed.\n", {
    status: 410,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}

export const config = {
  matcher: [
    "/analytics/:path*",
    "/brief/:path*",
    "/learn/:path*",
    "/api/stats/:path*",
    "/api/track/:path*",
    "/api/brief/:path*",
  ],
};
