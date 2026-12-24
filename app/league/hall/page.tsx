import type { Metadata } from "next";
import { HallOfFame } from "@/components/world/HallOfFame";

export const metadata: Metadata = { title: "Hall of Fame — Kernel Clash" };

export default function HallPage() {
  return <HallOfFame />;
}
