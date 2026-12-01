import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LevelView from "@/components/LevelView";
import { LEVELS } from "@/lib/problems";
import { LEVEL_ORDER, isLevel } from "@/lib/stages";

export function generateStaticParams() {
  return LEVEL_ORDER.map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const { level } = await params;
  return { title: isLevel(level) ? `${LEVELS[level].name} · Apex Code Master` : "Apex Code Master" };
}

export default async function Page({ params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  if (!isLevel(level)) notFound();
  return <LevelView level={level} />;
}
