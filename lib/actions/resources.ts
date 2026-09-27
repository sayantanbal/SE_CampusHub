"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { idSchema, parseForm, resourceDetailsSchema, resourceSchema } from "@/lib/validation";
import { failed, succeeded } from "./result";

// The file itself is uploaded from the browser straight to the private "resources"
// bucket (see components/ui/file-upload.tsx). These actions manage the database row.

function refreshResourcePages() {
  revalidatePath("/resources");
  revalidatePath("/dashboard");
  revalidatePath("/admin/resources");
}

export async function createResource(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(resourceSchema, formData);
  if (error) return error;

  // The storage policy only lets users upload into their own folder; make sure the
  // row points at a file in that folder too.
  if (!data.file_path.startsWith(`${user.id}/`)) {
    return { ok: false, message: "Please upload the file again.", errors: { file_path: ["Upload the file again."] } };
  }

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("resources").insert({ ...data, uploaded_by: user.id });

  if (dbError) {
    // Do not leave an orphaned file behind if the row could not be saved.
    await supabase.storage.from("resources").remove([data.file_path]);
    return failed(dbError, "Could not save the resource.");
  }

  refreshResourcePages();
  return succeeded(`"${data.title}" shared with everyone.`);
}

export async function updateResource(
  resourceId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  if (!idSchema.safeParse(resourceId).success) return { ok: false, message: "Invalid resource." };
  const { data, error } = parseForm(resourceDetailsSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  // RLS only allows the uploader or an admin to update; for anyone else no row matches.
  const { data: updated, error: dbError } = await supabase
    .from("resources")
    .update(data)
    .eq("id", resourceId)
    .select("id");
  if (dbError) return failed(dbError, "Could not update the resource.");
  if (!updated.length) return { ok: false, message: "You can only edit resources you uploaded." };

  refreshResourcePages();
  return succeeded("Resource updated.");
}

export async function deleteResource(resourceId: string): Promise<ActionState> {
  await requireUser();
  if (!idSchema.safeParse(resourceId).success) return { ok: false, message: "Invalid resource." };

  const supabase = await createClient();
  // RLS only allows the uploader or an admin to delete; for anyone else nothing is returned.
  const { data: deleted, error } = await supabase
    .from("resources")
    .delete()
    .eq("id", resourceId)
    .select("file_path");
  if (error) return failed(error, "Could not delete the resource.");
  if (!deleted.length) return { ok: false, message: "You can only delete resources you uploaded." };

  const { error: storageError } = await supabase.storage.from("resources").remove([deleted[0].file_path]);
  if (storageError) console.error(storageError);

  refreshResourcePages();
  return succeeded("Resource deleted.");
}
