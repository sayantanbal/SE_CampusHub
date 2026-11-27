import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { docsDiagrams } from "@/lib/docs";
import { PlantUmlPlayground } from "@/components/docs/plantuml-playground";

export const metadata: Metadata = { title: "Diagram playground" };

export default async function DocsPlaygroundPage() {
  await requireAdmin();

  return (
    <main className="min-h-dvh px-4 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/docs"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-pine-800 hover:underline"
        >
          <ArrowLeft className="size-4" />
          Back to project docs
        </Link>
        <PlantUmlPlayground diagrams={docsDiagrams} />
      </div>
    </main>
  );
}
