import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Only needed when "Confirm email" is turned on in Supabase (see README).
// The confirmation email links here with a one-time token; verifying it
// signs the student in and stores the session cookie.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Expired or already-used link: send the student to log in normally.
  return NextResponse.redirect(new URL("/login?confirm=failed", request.url));
}
