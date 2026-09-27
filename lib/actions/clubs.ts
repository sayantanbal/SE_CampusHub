"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { clubSchema, idSchema, parseForm } from "@/lib/validation";
import { failed, succeeded, UNIQUE_VIOLATION } from "./result";

// Every Server Action is a public POST endpoint, so each one checks the user
// itself (requireUser / requireAdmin). RLS in the database checks again.

function refreshClubPages(clubId?: string) {
  revalidatePath("/clubs");
  if (clubId) revalidatePath(`/clubs/${clubId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin/clubs");
  revalidatePath("/");
}

const duplicateName = {
  ok: false,
  message: "A club with this name already exists.",
  errors: { name: ["A club with this name already exists."] },
};

// ---------- student actions ----------

export async function joinClub(clubId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!idSchema.safeParse(clubId).success) return { ok: false, message: "Invalid club." };

  const supabase = await createClient();
  const { error } = await supabase.from("club_members").insert({ club_id: clubId, user_id: user.id });

  if (error?.code === UNIQUE_VIOLATION) return { ok: false, message: "You are already a member of this club." };
  if (error) return failed(error, "Could not join the club.");

  refreshClubPages(clubId);
  return succeeded("Welcome to the club!");
}

export async function leaveClub(clubId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!idSchema.safeParse(clubId).success) return { ok: false, message: "Invalid club." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("club_members")
    .delete()
    .eq("club_id", clubId)
    .eq("user_id", user.id);
  if (error) return failed(error, "Could not leave the club.");

  refreshClubPages(clubId);
  return succeeded("You left the club.");
}

// ---------- admin actions ----------

export async function createClub(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const { data, error } = parseForm(clubSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("clubs").insert({ ...data, created_by: admin.id });

  if (dbError?.code === UNIQUE_VIOLATION) return duplicateName;
  if (dbError) return failed(dbError, "Could not create the club.");

  refreshClubPages();
  return succeeded(`"${data.name}" created.`);
}

export async function updateClub(
  clubId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(clubId).success) return { ok: false, message: "Invalid club." };
  const { data, error } = parseForm(clubSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("clubs").update(data).eq("id", clubId);

  if (dbError?.code === UNIQUE_VIOLATION) return duplicateName;
  if (dbError) return failed(dbError, "Could not update the club.");

  refreshClubPages(clubId);
  return succeeded(`"${data.name}" updated.`);
}

export async function deleteClub(clubId: string): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(clubId).success) return { ok: false, message: "Invalid club." };

  const supabase = await createClient();
  // Memberships and comments are removed by "on delete cascade".
  const { error } = await supabase.from("clubs").delete().eq("id", clubId);
  if (error) return failed(error, "Could not delete the club.");

  refreshClubPages(clubId);
  return succeeded("Club deleted.");
}
