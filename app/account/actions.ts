"use server";

import { revalidatePath } from "next/cache";
import {
  databaseError,
  formText,
  getMemberSession,
} from "@/lib/members/server";
import { isWorkId, type WorkspaceResult } from "@/lib/members/types";

export async function saveMemberProfile(
  data: FormData,
): Promise<WorkspaceResult> {
  const name = formText(data, "displayName");
  const headline = formText(data, "headline");
  const bio = formText(data, "bio");
  if (!name || name.length > 80 || headline.length > 120 || bio.length > 1600)
    return { error: "invalidProfile" };
  try {
    const session = await getMemberSession();
    if (!session) return { error: "workspaceSignIn" };
    const { error } = await session.client.from("member_profiles").upsert({
      user_id: session.user.id,
      display_name: name,
      headline,
      bio,
      is_public: data.get("publicProfile") === "on",
    });
    if (!error) revalidatePath(`/members/${session.user.id}`);
    return error ? { error: databaseError(error) } : { success: true };
  } catch {
    return { error: "workspaceSaveFailed" };
  }
}

export async function setWorkVisibility(
  id: string,
  published: boolean,
): Promise<WorkspaceResult> {
  if (!isWorkId(id) || typeof published !== "boolean")
    return { error: "invalidWork" };
  try {
    const session = await getMemberSession();
    if (!session) return { error: "workspaceSignIn" };
    const { data, error } = await session.client
      .from("member_work")
      .update({ is_published: published })
      .eq("id", id)
      .eq("owner_id", session.user.id)
      .select("id")
      .maybeSingle();
    if (error) return { error: databaseError(error) };
    if (data) {
      revalidatePath("/projects");
      revalidatePath(`/projects/${id}`);
      revalidatePath(`/members/${session.user.id}`);
    }
    return data ? { success: true } : { error: "workspaceSaveFailed" };
  } catch {
    return { error: "workspaceSaveFailed" };
  }
}

export async function updateWorkText(
  id: string,
  data: FormData,
): Promise<WorkspaceResult> {
  const title = formText(data, "title");
  const description = formText(data, "description");
  if (
    !isWorkId(id) ||
    !title ||
    title.length > 120 ||
    !description ||
    description.length > 4000
  ) {
    return { error: "invalidWork" };
  }
  try {
    const session = await getMemberSession();
    if (!session) return { error: "workspaceSignIn" };
    const { data: saved, error } = await session.client
      .from("member_work")
      .update({ title, description })
      .eq("id", id)
      .eq("owner_id", session.user.id)
      .select("id")
      .maybeSingle();
    if (error) return { error: databaseError(error) };
    if (saved) {
      revalidatePath("/projects");
      revalidatePath(`/projects/${id}`);
      revalidatePath(`/members/${session.user.id}`);
    }
    return saved ? { success: true } : { error: "workspaceSaveFailed" };
  } catch {
    return { error: "workspaceSaveFailed" };
  }
}

export async function addCollaboration(
  data: FormData,
): Promise<WorkspaceResult> {
  const name = formText(data, "collaborator");
  const role = formText(data, "role");
  const note = formText(data, "note");
  const workId = formText(data, "workId");
  const date = formText(data, "workedOn");
  if (
    !name ||
    name.length > 120 ||
    role.length > 100 ||
    note.length > 500 ||
    (workId && !isWorkId(workId)) ||
    (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))
  ) {
    return { error: "invalidCollaboration" };
  }
  try {
    const session = await getMemberSession();
    if (!session) return { error: "workspaceSignIn" };
    if (workId) {
      const { data: work, error } = await session.client
        .from("member_work")
        .select("id")
        .eq("id", workId)
        .eq("owner_id", session.user.id)
        .eq("kind", "project")
        .maybeSingle();
      if (error) return { error: databaseError(error) };
      if (!work) return { error: "invalidCollaboration" };
    }
    const { error } = await session.client
      .from("member_collaborations")
      .insert({
        owner_id: session.user.id,
        collaborator_name: name,
        role,
        note,
        work_id: workId || null,
        worked_on: date || null,
      });
    return error ? { error: databaseError(error) } : { success: true };
  } catch {
    return { error: "workspaceSaveFailed" };
  }
}

export async function removeCollaboration(
  id: string,
): Promise<WorkspaceResult> {
  if (!isWorkId(id)) return { error: "invalidCollaboration" };
  try {
    const session = await getMemberSession();
    if (!session) return { error: "workspaceSignIn" };
    const { error } = await session.client
      .from("member_collaborations")
      .delete()
      .eq("id", id)
      .eq("owner_id", session.user.id);
    return error ? { error: databaseError(error) } : { success: true };
  } catch {
    return { error: "workspaceSaveFailed" };
  }
}
