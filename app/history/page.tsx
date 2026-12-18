import type { Metadata } from "next";
import { HistoryScreen } from "@/components/screens";

export const metadata: Metadata = { title: "Your reports" };

export default function Page() {
  return <HistoryScreen />;
}
