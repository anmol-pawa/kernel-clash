import type { Metadata } from "next";
import { PerfLab } from "@/components/world/PerfLab";

export const metadata: Metadata = { title: "Perf Tools Lab — Kernel Clash" };

export default function PerfLabPage() {
  return <PerfLab />;
}
