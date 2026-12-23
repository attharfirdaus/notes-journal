import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { todayInTz } from "@/lib/time";
import type { CardData } from "@/lib/cards";
import type { JournalEntry } from "@/lib/types";
import { JournalEditor } from "./journal-editor";

export const metadata: Metadata = { title: "Journal entry" };

export default async function JournalEntryPage({ params }: PageProps<"/journal/[date]">) {
  const { date } = await params;
  // A real calendar date: Date.parse alone accepts "2026-02-31" and rolls it into March.
  const isDate = z.iso.date().safeParse(date).success;
  const supabase = await createClient();

  // Whether the date is in the future can only be decided once the profile's
  // time zone is known, but the entry for a concrete date can be read straight
  // away, so both go out at once. "today" and malformed dates redirect below
  // and never need the query.
  const [profile, entry, letter] = await Promise.all([
    requireProfile(),
    isDate
      ? supabase
          .from("journal_entries")
          .select("id,entry_date,content,mood,feelings,prompt,card,card_data,counts_for_streak,updated_at")
          .eq("entry_date", date)
          .maybeSingle()
      : null,
    isDate
      ? supabase
          .from("journal_entries")
          .select("card_data")
          .eq("card", "chain_letter")
          .eq("card_data->>done", "true")
          .lt("entry_date", date)
          .order("entry_date", { ascending: false })
          .limit(1)
          .maybeSingle()
      : null,
  ]);

  const today = todayInTz(profile.timezone);
  if (date === "today") redirect(`/journal/${today}`);
  if (!isDate) notFound();
  if (date > today) redirect(`/journal/${today}`);

  // Showing a blank page here would invite someone to write over the real one.
  if (entry?.error) throw new Error(entry.error.message);

  return (
    <JournalEditor
      key={date}
      date={date}
      today={today}
      entry={(entry?.data as JournalEntry | null) ?? null}
      pastQuestion={(letter?.data?.card_data as CardData | undefined)?.fields.question ?? null}
    />
  );
}
