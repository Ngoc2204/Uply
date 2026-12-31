import { NextResponse, type NextRequest } from "next/server";

export const config = { matcher: "/api/:path*" };

/**
 * The API only sees this server's address, so report who is visiting. The
 * shared secret stops anyone else from claiming an address of their choice.
 */
export function proxy(request: NextRequest) {
  const secret = process.env.PROXY_SECRET;
  // Vercel overwrites x-forwarded-for, so visitors cannot forge it there.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  if (!secret || !visitor) return NextResponse.next();

  const headers = new Headers(request.headers);
  headers.set("x-uply-proxy-secret", secret);
  headers.set("x-uply-client-ip", visitor);
  return NextResponse.next({ request: { headers } });
}
