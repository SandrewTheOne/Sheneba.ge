import { NextResponse } from "next/server";
import { categories, locations, projectTypes } from "@/data/categories";
import {
  databaseError,
  formText,
  getMemberSession,
} from "@/lib/members/server";
import { IMAGE_BUCKET, isWorkId, MAX_IMAGE_SIZE } from "@/lib/members/types";

const allowedImages: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function matchesImageType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg")
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (file.type === "image/png")
    return [137, 80, 78, 71, 13, 10, 26, 10].every(
      (byte, index) => bytes[index] === byte,
    );
  return (
    new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
    new TextDecoder().decode(bytes.slice(8)) === "WEBP"
  );
}

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  try {
    if (Number(request.headers.get("content-length")) > MAX_IMAGE_SIZE + 65536)
      return failure("invalidWorkImage", 413);
    const session = await getMemberSession();
    if (!session) return failure("workspaceSignIn", 401);
    const { client, user, site } = session;
    const origin = request.headers.get("origin");
    if (
      origin &&
      origin !== site.origin &&
      origin !== new URL(request.url).origin
    )
      return failure("workspaceSaveFailed", 403);

    const data = await request.formData();
    const id = formText(data, "id");
    const kind = formText(data, "kind");
    const title = formText(data, "title");
    const description = formText(data, "description");
    const published = formText(data, "visibility") === "public";
    if (
      !isWorkId(id) ||
      (kind !== "project" && kind !== "post") ||
      !title ||
      title.length > 120 ||
      !description ||
      description.length > 4000
    ) {
      return failure("invalidWork", 400);
    }

    const category = kind === "project" ? formText(data, "category") : null;
    const type = kind === "project" ? formText(data, "type") : null;
    const location = kind === "project" ? formText(data, "location") : null;
    const budgetText = kind === "project" ? formText(data, "budget") : "";
    const budget = budgetText ? Number(budgetText) : null;
    if (
      kind === "project" &&
      (!categories.some((item) => item.id === category) ||
        !projectTypes.some((item) => item.id === type) ||
        !locations.some((item) => item.id === location) ||
        (budget !== null &&
          (!Number.isFinite(budget) || budget < 0 || budget > 9999999999.99)))
    ) {
      return failure("invalidWork", 400);
    }

    const { data: existing, error: lookupError } = await client
      .from("member_work")
      .select("id,is_published")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (lookupError) return failure(databaseError(lookupError), 503);
    if (existing)
      return NextResponse.json({ id, published: existing.is_published });

    const image = data.get("image");
    let path: string | null = null;
    const storage = client.storage.from(IMAGE_BUCKET);
    if (image instanceof File && image.size > 0) {
      const extension = allowedImages[image.type];
      if (
        image.size > MAX_IMAGE_SIZE ||
        !extension ||
        !(await matchesImageType(image))
      )
        return failure("invalidWorkImage", 400);
      path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const upload = await storage.upload(path, image, {
        contentType: image.type,
      });
      if (upload.error) return failure("workUploadFailed", 503);
    }

    // A failed insert should not keep an unused upload. The storage policy preserves linked images.
    let inserted = false;
    try {
      const { error } = await client.from("member_work").insert({
        id,
        owner_id: user.id,
        kind,
        title,
        description,
        category,
        project_type: type,
        location,
        budget,
        image_path: path,
        is_published: published,
      });
      if (error?.code === "23505") {
        const { data: saved } = await client
          .from("member_work")
          .select("is_published")
          .eq("id", id)
          .eq("owner_id", user.id)
          .maybeSingle();
        if (saved) return NextResponse.json({ id, published: saved.is_published });
      }
      if (error) return failure(databaseError(error), 503);
      inserted = true;
      return NextResponse.json({ id, published }, { status: 201 });
    } finally {
      if (!inserted && path)
        await storage.remove([path]).catch(() => undefined);
    }
  } catch {
    return failure("workspaceSaveFailed", 503);
  }
}
