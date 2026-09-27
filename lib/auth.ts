import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Data Access Layer for authentication.
// proxy.ts only does a quick redirect; the real checks happen here, close to
// the data, and must be repeated inside every Server Action and Route Handler.

/**
 * The logged-in user's profile, or null.
 * cache() makes repeated calls during one request hit the database only once.
 */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();

  // getClaims() verifies the session token's signature; getSession() must not be trusted on the server.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  // The role comes from the profiles table, never from user-editable metadata.
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return profile;
});

/** Use in pages and actions that need a logged-in user. */
export async function requireUser(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Use in pages and actions that only admins may use. */
export async function requireAdmin(): Promise<Profile> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}
