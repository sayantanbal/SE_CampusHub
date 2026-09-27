import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation";

// GET /resources/{id}/file             opens the file in the browser
// GET /resources/{id}/file?download=1  downloads it with its original name
// The "resources" bucket is private, so after checking the user we redirect to a
// signed URL that stops working after 60 seconds (a copied link soon stops working).
export async function GET(request: NextRequest, ctx: RouteContext<"/resources/[id]/file">) {
  // Route Handlers are not covered by the page layout, so check the user here too.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return fileNotFound();

  const supabase = await createClient();
  const { data: resource } = await supabase
    .from("resources")
    .select("file_path, file_name")
    .eq("id", id)
    .maybeSingle();
  if (!resource) return fileNotFound();

  const download = request.nextUrl.searchParams.get("download") === "1";
  const { data, error } = await supabase.storage
    .from("resources")
    .createSignedUrl(resource.file_path, 60, download ? { download: resource.file_name } : undefined);
  if (error) {
    console.error(error);
    return fileNotFound();
  }

  // 303 tells the browser to follow with a plain GET to the file.
  return Response.redirect(data.signedUrl, 303);
}

function fileNotFound() {
  return Response.json({ error: "File not found" }, { status: 404 });
}
