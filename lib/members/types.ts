export const IMAGE_BUCKET = "member-work";
export const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
export const MEMBER_PAGE_SIZE = 12;

export type WorkKind = "project" | "post";
export type WorkspaceTab = "projects" | "posts" | "collaborations";

export type MemberProfile = {
  user_id: string;
  display_name: string;
  headline: string;
  bio: string;
  is_public: boolean;
};

export type MemberWork = {
  id: string;
  owner_id: string;
  kind: WorkKind;
  title: string;
  description: string;
  category: string | null;
  project_type: string | null;
  location: string | null;
  budget: number | null;
  image_path: string | null;
  is_published: boolean;
  created_at: string;
};

export type WorkCard = Omit<MemberWork, "image_path"> & {
  imageUrl: string | null;
};

export type Collaboration = {
  id: string;
  collaborator_name: string;
  role: string;
  note: string;
  worked_on: string | null;
  work: { title: string } | null;
};

export type WorkspaceData = {
  profile: MemberProfile;
  entries: WorkCard[];
  collaborations: Collaboration[];
  projectChoices: { id: string; title: string }[];
  hasMore: boolean;
};

export type WorkspaceResult = { success: true } | { error: string };

export function isWorkId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

export function readPage(value?: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1;
}
