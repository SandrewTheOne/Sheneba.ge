import { AuthPage } from "@/components/auth-page";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <AuthPage state={status === "confirmed" ? "confirmed" : "invalid"} />;
}
