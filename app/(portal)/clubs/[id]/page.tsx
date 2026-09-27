import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, LogOut, Plus, Users } from "lucide-react";
import { Comments } from "@/components/comments";
import { ActionButton, ConfirmButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/avatar";
import { CategoryBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { CoverImage } from "@/components/ui/cover-image";
import { joinClub, leaveClub } from "@/lib/actions/clubs";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { embeddedCount, formatDate } from "@/lib/utils";
import { idSchema } from "@/lib/validation";

async function getClub(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("clubs").select("*, club_members(count)").eq("id", id).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: PageProps<"/clubs/[id]">): Promise<Metadata> {
  const club = await getClub((await params).id);
  return { title: club?.name ?? "Club not found" };
}

export default async function ClubPage({ params }: PageProps<"/clubs/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const club = await getClub(id);
  if (!club) notFound();

  const supabase = await createClient();
  const { data: members } = await supabase
    .from("club_members")
    .select("user_id, joined_at, member:profiles(full_name, avatar_url, department)")
    .eq("club_id", club.id)
    .order("joined_at", { ascending: false })
    .limit(8);

  const memberCount = embeddedCount(club.club_members);
  const { count: isMember } = await supabase
    .from("club_members")
    .select("*", { count: "exact", head: true })
    .eq("club_id", club.id)
    .eq("user_id", user.id);

  return (
    <>
      <Link href="/clubs" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All clubs
      </Link>

      <Card className="animate-rise overflow-hidden">
        <CoverImage src={club.image_url} alt={club.name} icon={Users} preload sizes="(min-width: 1280px) 1200px, 100vw" className="aspect-[21/9] max-h-80 w-full" />
        <div className="flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
          <div className="max-w-2xl">
            <CategoryBadge category={club.category} />
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{club.name}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <Users className="size-4" /> {memberCount} member{memberCount === 1 ? "" : "s"}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4" /> Created {formatDate(club.created_at)}
              </span>
            </div>
          </div>
          {isMember ? (
            <ConfirmButton
              action={leaveClub.bind(null, club.id)}
              title={`Leave ${club.name}?`}
              description="You can join again at any time."
              confirmLabel="Leave club"
              variant="outline"
            >
              <LogOut className="size-4" /> Leave club
            </ConfirmButton>
          ) : (
            <ActionButton action={joinClub.bind(null, club.id)} variant="accent" size="lg">
              <Plus className="size-4" /> Join club
            </ActionButton>
          )}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6 sm:p-8">
            <h2 className="text-xl font-semibold">About the club</h2>
            <p className="mt-3 leading-relaxed whitespace-pre-line text-ink/85">{club.description}</p>
          </Card>
          <Comments target="club" targetId={club.id} />
        </div>

        <Card className="self-start">
          <CardHeader title="Members" description={memberCount ? "Most recent first" : undefined} />
          {members?.length ? (
            <ul className="divide-y divide-line" role="list">
              {members.map(({ user_id, member }) => (
                <li key={user_id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={member?.full_name || "Student"} src={member?.avatar_url} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {member?.full_name || "Student"}
                      {user_id === user.id && <span className="text-muted"> (you)</span>}
                    </p>
                    {member?.department && <p className="truncate text-xs text-muted">{member.department}</p>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-sm text-muted">No members yet. Be the first to join!</p>
          )}
          {memberCount > 8 && <p className="border-t border-line px-5 py-3 text-xs text-muted">and {memberCount - 8} more</p>}
        </Card>
      </div>
    </>
  );
}
