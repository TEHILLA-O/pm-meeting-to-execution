import { NextResponse, type NextRequest } from "next/server";
import { corsHeaders, originAllowed } from "@/lib/cors";

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!originAllowed(origin, host)) {
    return NextResponse.json({ error: "This origin is not allowed." }, { status: 403 });
  }
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: corsHeaders(origin, host) });
  }
  const response = NextResponse.next();
  corsHeaders(origin, host).forEach((value, key) => response.headers.set(key, value));
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
