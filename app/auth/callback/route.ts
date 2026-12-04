import { NextResponse } from "next/server";
import { getAuthClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  let destination = new URL("/auth?status=invalid", origin);
  try {
    const configured = await getAuthClient();
    if (configured) {
      const { client, site } = configured;
      destination = new URL("/auth?status=invalid", site);
      const hash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      const code = searchParams.get("code");
      const verify =
        hash && (type === "email" || type === "recovery")
          ? await client.auth.verifyOtp({ token_hash: hash, type })
          : code
            ? await client.auth.exchangeCodeForSession(code)
            : null;

      if (verify?.data.session && !verify.error) {
        const recovery =
          type === "recovery" || searchParams.get("flow") === "recovery";
        destination = new URL(
          recovery ? "/auth/reset-password" : "/auth?status=confirmed",
          site,
        );
      }
    }
  } catch {
    // Expired links and upstream failures lead to the same recovery screen.
  }
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
