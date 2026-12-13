import { WorkGallery } from "@/components/public-work";
import { listPublishedWork } from "@/lib/members/server";
import { readPage } from "@/lib/members/types";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = readPage((await searchParams).page);
  const result = await listPublishedWork(page);
  return <WorkGallery page={page} {...result} />;
}
