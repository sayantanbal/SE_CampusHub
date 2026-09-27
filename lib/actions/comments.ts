"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { commentSchema, idSchema, parseForm } from "@/lib/validation";
import { failed, succeeded } from "./result";

export type CommentTarget = "club" | "event";

const pagePath = (target: CommentTarget, targetId: string) =>
  target === "club" ? `/clubs/${targetId}` : `/events/${targetId}`;

/** Bind the target first: addComment.bind(null, "club", club.id) */
export async function addComment(
  target: CommentTarget,
  targetId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if ((target !== "club" && target !== "event") || !idSchema.safeParse(targetId).success) {
    return { ok: false, message: "Invalid discussion." };
  }
  const { data, error } = parseForm(commentSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("comments").insert({
    content: data.content,
    author_id: user.id,
    club_id: target === "club" ? targetId : null,
    event_id: target === "event" ? targetId : null,
  });
  if (dbError) return failed(dbError, "Could not post your comment.");

  revalidatePath(pagePath(target, targetId));
  return succeeded("Comment posted.");
}

export async function deleteComment(commentId: string): Promise<ActionState> {
  await requireUser();
  if (!idSchema.safeParse(commentId).success) return { ok: false, message: "Invalid comment." };

  const supabase = await createClient();
  // RLS only lets the author (or an admin) delete; for anyone else nothing is returned.
  const { data: deleted, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .select("club_id, event_id");
  if (error) return failed(error, "Could not delete the comment.");
  if (!deleted.length) return { ok: false, message: "You can only delete your own comments." };

  const { club_id, event_id } = deleted[0];
  revalidatePath(club_id ? pagePath("club", club_id) : pagePath("event", event_id!));
  return succeeded("Comment deleted.");
}
