import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ClubCard } from "@/components/club-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SearchFilter } from "@/components/ui/search-filter";
import { requireUser } from "@/lib/auth";
import { CLUB_CATEGORIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { embeddedCount, firstParam, likePattern } from "@/lib/utils";

export const metadata: Metadata = { title: "Clubs" };

export default async function ClubsPage({ searchParams }: PageProps<"/clubs">) {
  const user = await requireUser();
  const params = await searchParams;
  const q = firstParam(params.q);
  const category = firstParam(params.category);

  const supabase = await createClient();
  let query = supabase.from("clubs").select("*, club_members(count)").order("name");
  if (q) query = query.or(`name.ilike.${likePattern(q)},description.ilike.${likePattern(q)}`);
  if (category) query = query.eq("category", category);

  // Both queries are independent, so run them at the same time.
  const [{ data: clubs, error }, { data: memberships }] = await Promise.all([
    query,
    supabase.from("club_members").select("club_id").eq("user_id", user.id),
  ]);
  if (error) throw error;

  const joined = new Set(memberships?.map((membership) => membership.club_id));

  return (
    <>
      <PageHeader
        eyebrow="Explore"
        title="Clubs & societies"
        description="Find your people. Join clubs to get updates and take part in their events."
      />
      <SearchFilter
        action="/clubs"
        query={q}
        placeholder="Search clubs by name or description"
        filter={{ name: "category", label: "All categories", value: category, options: CLUB_CATEGORIES }}
      />

      {clubs.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || category ? "No clubs match your search" : "No clubs yet"}
          description={q || category ? "Try a different search term or category." : "Clubs created by the admin will appear here."}
        />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" role="list">
          {clubs.map((club, index) => (
            <li key={club.id} className="animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
              <ClubCard club={club} members={embeddedCount(club.club_members)} joined={joined.has(club.id)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
