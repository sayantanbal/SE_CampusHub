"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, Role } from "@/lib/types";
import { idSchema } from "@/lib/validation";
import { failed, succeeded } from "./result";

// Admin-only actions on user accounts. They use the secret-key client because
// the role column cannot be changed through the normal API (see schema.sql),
// and deleting a login account is an Auth admin operation.

export async function setUserRole(userId: string, role: Role): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(userId).success || (role !== "student" && role !== "admin")) {
    return { ok: false, message: "Invalid request." };
  }
  if (userId === admin.id) return { ok: false, message: "You cannot change your own role." };

  const { error } = await createAdminClient().from("profiles").update({ role }).eq("id", userId);
  if (error) return failed(error, "Could not change the role.");

  revalidatePath("/admin/students");
  return succeeded(role === "admin" ? "User is now an admin." : "Admin rights removed.");
}

export async function deleteStudent(userId: string): Promise<ActionState> {
  const admin = await requireAdmin();
  if (!idSchema.safeParse(userId).success) return { ok: false, message: "Invalid request." };
  if (userId === admin.id) return { ok: false, message: "You cannot remove your own account." };

  const supabase = createAdminClient();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (!profile) return { ok: false, message: "Student not found." };
  if (profile.role === "admin") return { ok: false, message: "Remove admin rights before deleting this account." };

  // Supabase refuses to delete a user who still owns storage files, so remove their
  // uploads first. Everything in the database is removed by "on delete cascade".
  for (const bucket of ["resources", "avatars"] as const) {
    const { data: files } = await supabase.storage.from(bucket).list(userId, { limit: 1000 });
    if (files?.length) {
      await supabase.storage.from(bucket).remove(files.map((file) => `${userId}/${file.name}`));
    }
  }

  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) return failed(error, "Could not remove the student.");

  revalidatePath("/admin/students");
  revalidatePath("/admin");
  return succeeded("Student removed.");
}
