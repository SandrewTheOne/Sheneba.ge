import { notFound } from "next/navigation";
import { PublicMember } from "@/components/public-work";
import { getPublicProfile, listPublishedWork } from "@/lib/members/server";
import { isWorkId, readPage } from "@/lib/members/types";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  if (!isWorkId(id)) notFound();
  const page = readPage((await searchParams).page);
  const [profile, work] = await Promise.all([
    getPublicProfile(id),
    listPublishedWork(page, id),
  ]);
  if (!profile) notFound();
  return <PublicMember profile={profile} page={page} {...work} />;
}
