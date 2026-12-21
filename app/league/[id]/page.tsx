import type { Metadata } from "next";
import { LeagueFight } from "@/components/battle/LeagueFight";
import { ALL_FOES, FIGHTABLE } from "@/content/league";

/** One static page per playable League foe; any other id is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return FIGHTABLE.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `${ALL_FOES.find((f) => f.id === id)?.name ?? "The League"} — Kernel Clash` };
}

export default async function LeagueFightPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeagueFight foeId={id} />;
}
