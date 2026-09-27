"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { parseForm, profileSchema } from "@/lib/validation";
import { failed, succeeded, UNIQUE_VIOLATION } from "./result";

export async function updateProfile(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { data, error } = parseForm(profileSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  // Only these columns are updatable (column grant in schema.sql), so role and email cannot change here.
  const { error: dbError } = await supabase.from("profiles").update(data).eq("id", user.id);

  if (dbError?.code === UNIQUE_VIOLATION) {
    return {
      ok: false,
      message: "This student ID belongs to another account.",
      errors: { student_id: ["This student ID belongs to another account."] },
    };
  }
  if (dbError) return failed(dbError, "Could not save your profile.");

  // Name and photo also appear in the sidebar layout, so refresh every page.
  revalidatePath("/", "layout");
  return succeeded("Profile saved.");
}
