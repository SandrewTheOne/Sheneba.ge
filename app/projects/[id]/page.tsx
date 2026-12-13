import { notFound } from "next/navigation";
import { WorkDetail } from "@/components/public-work";
import { getPublishedWork } from "@/lib/members/server";
import { isWorkId } from "@/lib/members/types";

export const dynamic = "force-dynamic";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isWorkId(id)) notFound();
  const result = await getPublishedWork(id);
  if (!result) notFound();
  return <WorkDetail {...result} />;
}
