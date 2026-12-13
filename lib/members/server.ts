import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAuthClient } from "@/lib/supabase/server";
import {
  IMAGE_BUCKET,
  MEMBER_PAGE_SIZE,
  type MemberProfile,
  type MemberWork,
  type WorkCard,
} from "./types";

export const profileFields = "user_id,display_name,headline,bio,is_public";
export const workFields =
  "id,owner_id,kind,title,description,category,project_type,location,budget,image_path,is_published,created_at";

export async function getMemberSession() {
  const configured = await getAuthClient();
  if (!configured) return null;
  const {
    data: { user },
  } = await configured.client.auth.getUser();
  return user ? { ...configured, user } : null;
}

function getPublicClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  return url && key
    ? createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;
}

export function databaseError(error: { code?: string }) {
  return error.code === "42P01" || error.code === "PGRST205"
    ? "workspaceSetupRequired"
    : "workspaceSaveFailed";
}

export async function withImages(
  client: SupabaseClient,
  rows: MemberWork[],
): Promise<WorkCard[]> {
  const paths = rows.flatMap((row) => (row.image_path ? [row.image_path] : []));
  const images = new Map<string, string>();
  if (paths.length) {
    const { data } = await client.storage
      .from(IMAGE_BUCKET)
      .createSignedUrls(paths, 300);
    for (const entry of data ?? []) {
      if (entry.path && entry.signedUrl && !entry.error)
        images.set(entry.path, entry.signedUrl);
    }
  }
  return rows.map(({ image_path, ...row }) => ({
    ...row,
    imageUrl: image_path ? (images.get(image_path) ?? null) : null,
  }));
}

export async function listPublishedWork(page: number, ownerId?: string) {
  const client = getPublicClient();
  if (!client) return { entries: [], hasMore: false, unavailable: true };
  const start = (page - 1) * MEMBER_PAGE_SIZE;
  let query = client
    .from("member_work")
    .select(workFields)
    .eq("is_published", true);
  query = ownerId ? query.eq("owner_id", ownerId) : query.eq("kind", "project");
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + MEMBER_PAGE_SIZE)
    .returns<MemberWork[]>();
  if (error) return { entries: [], hasMore: false, unavailable: true };
  return {
    entries: await withImages(client, data.slice(0, MEMBER_PAGE_SIZE)),
    hasMore: data.length > MEMBER_PAGE_SIZE,
    unavailable: false,
  };
}

export async function getPublicProfile(id: string) {
  const client = getPublicClient();
  if (!client) return null;
  const { data } = await client
    .from("member_profiles")
    .select(profileFields)
    .eq("user_id", id)
    .eq("is_public", true)
    .maybeSingle<MemberProfile>();
  return data;
}

export async function getPublishedWork(id: string) {
  const client = getPublicClient();
  if (!client) return null;
  const { data } = await client
    .from("member_work")
    .select(workFields)
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle<MemberWork>();
  if (!data) return null;
  const [[entry], author] = await Promise.all([
    withImages(client, [data]),
    getPublicProfile(data.owner_id),
  ]);
  return { entry, author };
}

export function formText(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}
