import type { Metadata } from "next";
import { LoginScreen } from "@/components/screens";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <LoginScreen />;
}
