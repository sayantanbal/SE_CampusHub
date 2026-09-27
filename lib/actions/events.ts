"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { todayInIndia } from "@/lib/utils";
import { eventSchema, idSchema, parseForm } from "@/lib/validation";
import { failed, succeeded, UNIQUE_VIOLATION } from "./result";

function refreshEventPages(eventId?: string) {
  revalidatePath("/events");
  if (eventId) revalidatePath(`/events/${eventId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin/events");
  revalidatePath("/");
}

// ---------- student actions ----------

export async function registerForEvent(eventId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!idSchema.safeParse(eventId).success) return { ok: false, message: "Invalid event." };

  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select("event_date").eq("id", eventId).single();
  if (!event) return { ok: false, message: "This event no longer exists." };
  if (event.event_date < todayInIndia()) return { ok: false, message: "This event has already taken place." };

  // The unique (event_id, user_id) constraint prevents duplicate registrations and
  // the check_event_capacity trigger refuses the insert when the event is full.
  const { error } = await supabase.from("event_registrations").insert({ event_id: eventId, user_id: user.id });

  if (error?.code === UNIQUE_VIOLATION) return { ok: false, message: "You are already registered for this event." };
  if (error?.message.includes("EVENT_FULL")) return { ok: false, message: "Sorry, this event is full." };
  if (error) return failed(error, "Could not register for the event.");

  refreshEventPages(eventId);
  return succeeded("You're registered! See you there.");
}

export async function cancelRegistration(eventId: string): Promise<ActionState> {
  const user = await requireUser();
  if (!idSchema.safeParse(eventId).success) return { ok: false, message: "Invalid event." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_registrations")
    .delete()
    .eq("event_id", eventId)
    .eq("user_id", user.id);
  if (error) return failed(error, "Could not cancel the registration.");

  refreshEventPages(eventId);
  return succeeded("Registration cancelled.");
}

// ---------- admin actions ----------

export async function createEvent(_state: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const { data, error } = parseForm(eventSchema, formData);
  if (error) return error;

  const supabase = await createClient();
  const { error: dbError } = await supabase.from("events").insert({ ...data, created_by: admin.id });
  if (dbError) return failed(dbError, "Could not create the event.");

  refreshEventPages();
  return succeeded(`"${data.title}" created.`);
}

export async function updateEvent(
  eventId: string,
  _state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(eventId).success) return { ok: false, message: "Invalid event." };
  const { data, error } = parseForm(eventSchema, formData);
  if (error) return error;

  const supabase = await createClient();

  // Do not allow shrinking capacity below the number of people already registered.
  const { count } = await supabase
    .from("event_registrations")
    .select("*", { count: "exact", head: true })
    .eq("event_id", eventId);
  if (count && data.capacity < count) {
    const message = `${count} students are already registered, so capacity must be at least ${count}.`;
    return { ok: false, message, errors: { capacity: [message] } };
  }

  const { error: dbError } = await supabase.from("events").update(data).eq("id", eventId);
  if (dbError) return failed(dbError, "Could not update the event.");

  refreshEventPages(eventId);
  return succeeded(`"${data.title}" updated.`);
}

export async function deleteEvent(eventId: string): Promise<ActionState> {
  await requireAdmin();
  if (!idSchema.safeParse(eventId).success) return { ok: false, message: "Invalid event." };

  const supabase = await createClient();
  // Registrations and comments are removed by "on delete cascade".
  const { error } = await supabase.from("events").delete().eq("id", eventId);
  if (error) return failed(error, "Could not delete the event.");

  refreshEventPages(eventId);
  return succeeded("Event deleted.");
}
