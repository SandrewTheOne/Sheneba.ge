import type { Metadata } from "next";
import { MemberDashboard } from "@/components/member-dashboard";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <MemberDashboard />;
}
