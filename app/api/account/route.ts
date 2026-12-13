import { NextResponse } from "next/server";
import { accountFromUser } from "@/lib/supabase/server";
import {
  databaseError,
  getMemberSession,
  profileFields,
  withImages,
  workFields,
} from "@/lib/members/server";
import {
  MEMBER_PAGE_SIZE,
  readPage,
  type Collaboration,
  type MemberProfile,
  type MemberWork,
} from "@/lib/members/types";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  try {
    const session = await getMemberSession();
    if (!session)
      return NextResponse.json(
        { error: "workspaceSignIn" },
        { status: 401, headers },
      );
    const { client, user } = session;
    const params = new URL(request.url).searchParams;
    const start = (readPage(params.get("page")) - 1) * MEMBER_PAGE_SIZE;
    const tab = params.get("tab");
    const profileQuery = client
      .from("member_profiles")
      .select(profileFields)
      .eq("user_id", user.id)
      .maybeSingle<MemberProfile>();
    const common = {
      entries: [],
      collaborations: [],
      projectChoices: [],
      hasMore: false,
    };
    const fallbackProfile: MemberProfile = {
      user_id: user.id,
      display_name: accountFromUser(user).name,
      headline: "",
      bio: "",
      is_public: false,
    };

    if (tab === "collaborations") {
      const [profile, history, choices] = await Promise.all([
        profileQuery,
        client
          .from("member_collaborations")
          .select(
            "id,collaborator_name,role,note,worked_on,work:member_work(title)",
          )
          .eq("owner_id", user.id)
          .order("worked_on", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(start, start + MEMBER_PAGE_SIZE)
          .returns<Collaboration[]>(),
        client
          .from("member_work")
          .select("id,title")
          .eq("owner_id", user.id)
          .eq("kind", "project")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      const error = profile.error || history.error || choices.error;
      if (error)
        return NextResponse.json(
          { error: databaseError(error) },
          { status: 503, headers },
        );
      const collaborations = history.data ?? [];
      return NextResponse.json(
        {
          ...common,
          profile: profile.data ?? fallbackProfile,
          projectChoices: choices.data ?? [],
          collaborations: collaborations.slice(0, MEMBER_PAGE_SIZE),
          hasMore: collaborations.length > MEMBER_PAGE_SIZE,
        },
        { headers },
      );
    }

    const [profile, work] = await Promise.all([
      profileQuery,
      client
        .from("member_work")
        .select(workFields)
        .eq("owner_id", user.id)
        .eq("kind", tab === "posts" ? "post" : "project")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(start, start + MEMBER_PAGE_SIZE)
        .returns<MemberWork[]>(),
    ]);
    const error = profile.error || work.error;
    if (error)
      return NextResponse.json(
        { error: databaseError(error) },
        { status: 503, headers },
      );
    const rows = work.data ?? [];
    return NextResponse.json(
      {
        ...common,
        profile: profile.data ?? fallbackProfile,
        entries: await withImages(client, rows.slice(0, MEMBER_PAGE_SIZE)),
        hasMore: rows.length > MEMBER_PAGE_SIZE,
      },
      { headers },
    );
  } catch {
    return NextResponse.json(
      { error: "workspaceLoadFailed" },
      { status: 503, headers },
    );
  }
}
