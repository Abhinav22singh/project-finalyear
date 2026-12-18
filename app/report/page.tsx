import type { Metadata } from "next";
import { ReportScreen } from "@/components/screens";

export const metadata: Metadata = { title: "Report a pothole" };

export default function Page() {
  return <ReportScreen />;
}
