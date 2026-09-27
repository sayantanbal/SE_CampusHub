"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { loginSchema, parseForm, registerSchema } from "@/lib/validation";

export async function login(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { data, error } = parseForm(loginSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword(data);

  if (signInError) {
    const message =
      signInError.code === "email_not_confirmed"
        ? "Please confirm your email address first. Check your inbox for the link."
        : "Incorrect email or password.";
    return { ok: false, message };
  }

  // redirect() works by throwing, so it must stay outside any try/catch.
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function register(_state: ActionState, formData: FormData): Promise<ActionState> {
  const { data, error } = parseForm(registerSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { data: signUp, error: signUpError } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      // Saved in auth.users.raw_user_meta_data; the handle_new_user trigger
      // copies these values into the new profiles row.
      data: {
        full_name: data.full_name,
        student_id: data.student_id,
        department: data.department,
        year: data.year,
      },
    },
  });

  if (signUpError) {
    if (signUpError.code === "user_already_exists" || signUpError.code === "email_exists") {
      return {
        ok: false,
        message: "An account with this email already exists.",
        errors: { email: ["This email is already registered. Try logging in."] },
      };
    }
    if (signUpError.code === "weak_password") {
      return { ok: false, message: signUpError.message, errors: { password: [signUpError.message] } };
    }
    // The profile trigger failed, most likely the unique student ID constraint.
    if (signUpError.code === "unexpected_failure") {
      return {
        ok: false,
        message: "Could not create the account. This student ID may already be registered.",
        errors: { student_id: ["This student ID may already be registered."] },
      };
    }
    return { ok: false, message: signUpError.message };
  }

  // With "Confirm email" enabled in Supabase there is no session until the link is clicked.
  if (!signUp.session) {
    return {
      ok: true,
      message: "Account created. Check your email for a confirmation link, then log in.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  // scope "local" ends this browser's session only, not the user's other devices.
  await supabase.auth.signOut({ scope: "local" });

  revalidatePath("/", "layout");
  redirect("/login");
}
