"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { announcementSchema, idSchema, parseForm } from "@/lib/validation";
import { failed, succeeded } from "./result";

function refreshAnnouncementPages() {
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
  revalidatePath("/admin/announcements");
}

export async function createAnnouncement(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const { data, error } = parseForm(announcementSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("announcements").insert({ ...data, author_id: admin.id });
  if (dbError) return failed(dbError, "Could not publish the announcement.");

  refreshAnnouncementPages();
  return succeeded("Announcement published.");
}

export async function updateAnnouncement(
  announcementId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(announcementId).success) return { ok: false, message: "Invalid announcement." };
  const { data, error } = parseForm(announcementSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("announcements").update(data).eq("id", announcementId);
  if (dbError) return failed(dbError, "Could not update the announcement.");

  refreshAnnouncementPages();
  return succeeded("Announcement updated.");
}

export async function deleteAnnouncement(announcementId: string): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(announcementId).success) return { ok: false, message: "Invalid announcement." };

  const supabase = await createClient();
  const { error } = await supabase.from("announcements").delete().eq("id", announcementId);
  if (error) return failed(error, "Could not delete the announcement.");

  refreshAnnouncementPages();
  return succeeded("Announcement deleted.");
}
