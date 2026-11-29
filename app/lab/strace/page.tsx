import type { Metadata } from "next";
import { StraceLab } from "@/components/world/StraceLab";

export const metadata: Metadata = { title: "strace Reading Lab — Kernel Clash" };

export default function StraceLabPage() {
  return <StraceLab />;
}
