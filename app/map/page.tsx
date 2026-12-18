import type { Metadata } from "next";
import { MapScreen } from "@/components/screens";

export const metadata: Metadata = { title: "Pothole map" };

export default function Page() {
  return <MapScreen />;
}
