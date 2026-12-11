import type { Metadata } from "next";
import { Chains } from "@/components/world/Chains";

export const metadata: Metadata = { title: "Follow-up Chains — Kernel Clash" };

export default function ChainsPage() {
  return <Chains />;
}
