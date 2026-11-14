import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Workspace from "@/components/Workspace";
import { PROBLEMS, getProblem } from "@/lib/problems";

export function generateStaticParams() {
  return PROBLEMS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = getProblem((await params).id);
  return { title: p ? `${p.title} · Apex Code Master` : "Apex Code Master" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const problem = getProblem((await params).id);
  if (!problem) notFound();
  return <Workspace problem={problem} />;
}
