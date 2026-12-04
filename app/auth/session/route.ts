import { NextResponse } from "next/server";
import { accountFromUser, getAuthClient } from "@/lib/supabase/server";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const configured = await getAuthClient();
    if (!configured)
      return NextResponse.json(
        { account: null, available: false },
        { headers },
      );
    const { data } = await configured.client.auth.getUser();
    return NextResponse.json(
      {
        account: data.user ? accountFromUser(data.user) : null,
        available: true,
      },
      { headers },
    );
  } catch {
    return NextResponse.json({ account: null, available: false }, { headers });
  }
}
