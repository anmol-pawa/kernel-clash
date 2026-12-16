import type { Metadata } from "next";
import { League } from "@/components/world/League";

export const metadata: Metadata = { title: "The League — Kernel Clash" };

export default function LeaguePage() {
  return <League />;
}
