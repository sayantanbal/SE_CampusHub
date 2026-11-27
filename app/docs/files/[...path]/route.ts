import { readFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { allowedDocsFiles } from "@/lib/docs";

const contentTypes: Record<string, string> = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".puml": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
};

export async function GET(_request: Request, ctx: RouteContext<"/docs/files/[...path]">) {
  await requireAdmin();

  const { path: segments } = await ctx.params;
  const relativePath = segments.join("/");
  if (!allowedDocsFiles.has(relativePath)) return notFound();

  const docsRoot = path.resolve(process.cwd(), "docs");
  const absolutePath = path.resolve(docsRoot, ...segments);
  const relativeToDocs = path.relative(docsRoot, absolutePath);
  if (relativeToDocs.startsWith("..") || path.isAbsolute(relativeToDocs)) return notFound();

  let contents: Uint8Array;
  try {
    contents = new Uint8Array(await readFile(absolutePath));
  } catch (error) {
    console.error("Could not read an allowlisted docs file.", error);
    return notFound();
  }

  const extension = path.extname(relativePath).toLowerCase();
  const filename = path.basename(relativePath);
  const disposition = extension === ".docx" ? "attachment" : "inline";

  const headers = new Headers({
    "Cache-Control": "private, no-store, max-age=0",
    "Content-Disposition": `${disposition}; filename="${filename}"`,
    "Content-Type": contentTypes[extension],
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
  });
  if (extension === ".svg") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  }

  const body = new ArrayBuffer(contents.byteLength);
  new Uint8Array(body).set(contents);
  return new Response(body, { headers });
}

function notFound() {
  return Response.json({ error: "File not found" }, { status: 404 });
}
