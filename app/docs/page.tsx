import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ExternalLink, FileDown, Presentation } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { requireAdmin } from "@/lib/auth";
import { docsDiagrams, docsFileUrl, reportDocuments } from "@/lib/docs";

export const metadata: Metadata = { title: "Project documentation" };

export default async function DocsPage() {
  await requireAdmin();

  return (
    <main className="min-h-dvh px-4 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-pine-800 hover:underline"
        >
          <ArrowLeft className="size-4" />
          Back to CampusHub
        </Link>

        <PageHeader
          eyebrow="Admin documentation"
          title="CampusHub project docs"
          description="Browse both diagram versions, open the report files, or arrange diagram elements for a classroom presentation."
          action={
            <Link
              href="/docs/playground"
              className="inline-flex items-center gap-2 rounded-xl bg-pine-800 px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-pine-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-600"
            >
              <Presentation className="size-4" />
              Open diagram playground
            </Link>
          }
        />

        <section aria-labelledby="report-heading" className="mb-12">
          <h2 id="report-heading" className="mb-4 text-2xl font-semibold">
            Project report
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2" role="list">
            {reportDocuments.map((document) => {
              const isPdf = document.path.endsWith(".pdf");
              return (
                <li key={document.path} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                  <h3 className="text-lg font-semibold">{document.label}</h3>
                  <p className="mt-1 text-sm text-muted">{document.description}</p>
                  <a
                    href={docsFileUrl(document.path)}
                    target={isPdf ? "_blank" : undefined}
                    rel={isPdf ? "noreferrer" : undefined}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-pine-700 px-3 py-2 text-sm font-semibold text-pine-800 hover:bg-pine-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-600"
                  >
                    {isPdf ? <ExternalLink className="size-4" /> : <FileDown className="size-4" />}
                    {isPdf ? "Open PDF" : "Download DOCX"}
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="diagrams-heading">
          <div className="mb-5">
            <h2 id="diagrams-heading" className="text-2xl font-semibold">
              Diagrams
            </h2>
            <p className="mt-1 text-sm text-muted">
              Open a full-size SVG or PNG, or inspect the editable PlantUML source. File links are admin-protected too.
            </p>
          </div>
          <div className="space-y-6">
            {docsDiagrams.map((diagram) => (
              <article
                key={diagram.id}
                className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6"
              >
                <h3 className="mb-4 text-xl font-semibold">{diagram.title}</h3>
                <div className="grid gap-5 lg:grid-cols-2">
                  {(["simplified", "full"] as const).map((variant) => {
                    const files = diagram[variant];
                    const heading = variant === "simplified" ? "Simplified" : "Full diagram";
                    return (
                      <section key={variant} aria-label={`${diagram.title}: ${heading}`}>
                        <h4 className="mb-2 font-semibold">{heading}</h4>
                        <a
                          href={docsFileUrl(files.svg)}
                          target="_blank"
                          rel="noreferrer"
                          className="relative block h-64 overflow-hidden rounded-xl border border-line bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-600"
                          aria-label={`Open full-size ${heading.toLowerCase()} ${diagram.title} diagram`}
                        >
                          <Image
                            src={docsFileUrl(files.svg)}
                            alt={`${heading} ${diagram.title} diagram`}
                            fill
                            unoptimized
                            sizes="(min-width: 1024px) 50vw, 100vw"
                            className="object-contain p-2"
                          />
                        </a>
                        <div className="mt-3 flex flex-wrap gap-2 text-sm">
                          <a
                            href={docsFileUrl(files.svg)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-line px-3 py-1.5 font-medium hover:bg-pine-50"
                          >
                            Open SVG
                          </a>
                          <a
                            href={docsFileUrl(files.png)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-line px-3 py-1.5 font-medium hover:bg-pine-50"
                          >
                            Open PNG
                          </a>
                          <a
                            href={docsFileUrl(files.puml)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg border border-line px-3 py-1.5 font-medium hover:bg-pine-50"
                          >
                            PlantUML source
                          </a>
                        </div>
                      </section>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
