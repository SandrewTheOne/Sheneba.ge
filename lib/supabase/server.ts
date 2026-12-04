import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Account } from "@/lib/auth";

export async function getAuthClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const siteUrl = process.env.AUTH_SITE_URL;
  if (!url || !key || !siteUrl) return null;

  const site = new URL(siteUrl);
  const store = await cookies();
  const client = createServerClient(url, key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: site.protocol === "https:",
    },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (updates) => {
        for (const { name, value, options } of updates) {
          store.set(name, value, options);
        }
      },
    },
  });

  return { client, site };
}

export function accountFromUser(user: User): Account {
  const name: unknown = user.user_metadata?.full_name;
  return {
    email: user.email ?? "",
    name: typeof name === "string" ? name : "",
  };
}
