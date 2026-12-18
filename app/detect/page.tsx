import type { Metadata } from "next";
import { DetectScreen } from "@/components/screens";

export const metadata: Metadata = { title: "Live detection" };

export default function Page() {
  return <DetectScreen />;
}
