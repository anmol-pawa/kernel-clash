import type { Metadata } from "next";
import { Readiness } from "@/components/world/Readiness";

export const metadata: Metadata = { title: "Readiness — Kernel Clash" };

export default function ReadinessPage() {
  return <Readiness />;
}
