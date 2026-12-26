import type { Metadata } from "next";
import Link from "@/components/link";
import { Morph } from "@/components/page-motion";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth";
import { cardPreview, isCardKey } from "@/lib/cards";
import { getStreak } from "@/lib/home-data";
import { moodInfo } from "@/lib/journal";
import { plainSnippet } from "@/lib/markdown";
import { formatDate, todayInTz } from "@/lib/time";
import type { JournalEntry } from "@/lib/types";
import { Sticker } from "@/components/sticker-art";
import { StreakCard } from "@/components/streak-card";
import { EmptyState, PageHeader } from "@/components/ui";
import { JournalCalendar } from "./journal-calendar";
import { JournalFilters } from "./journal-filters";
import { CalendarHeart, Flame, PenLine, StickyNote } from "lucide-react";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalPage({ searchParams }: PageProps<"/journal">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const mood = typeof sp.mood === "string" ? Number(sp.mood) : 0;
  const view = sp.view === "calendar" ? "calendar" : "list";

  const supabase = await createClient();
  let query = supabase
    .from("journal_entries")
    .select("id,entry_date,content,mood,feelings,prompt,card,card_data,counts_for_streak,updated_at")
    .order("entry_date", { ascending: false })
    .limit(view === "calendar" ? 400 : 100);
  if (q) query = query.ilike("content", `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`);
  if (mood >= 1 && mood <= 5) query = query.eq("mood", mood);

  // The profile is only needed for the time zone further down, so it goes out
  // together with the entries instead of ahead of them.
  const [profile, { data, error }, streak] = await Promise.all([requireProfile(), query, getStreak()]);
  if (error) throw new Error(error.message);
  const today = todayInTz(profile.timezone);
  const entries = data as JournalEntry[];
  const wroteToday = entries.some((e) => e.entry_date === today) || streak.wrote_today;

  return (
    <div>
      <PageHeader title="Journal" icon="ui-journal">
        <Link
          href="/journal/today"
          className="btn-pop inline-flex h-11 items-center gap-2 rounded-btn bg-primary px-4 font-bold text-primary-ink"
        >
          <PenLine size={18} aria-hidden /> {wroteToday ? "Continue today" : "Write today"}
        </Link>
      </PageHeader>

      <div className="mb-5">
        <StreakCard streak={streak} />
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[
            { href: "/journal/stickers", label: "Sticker album", Icon: StickyNote },
            { href: "/journal/recap", label: "Monthly recap", Icon: CalendarHeart },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-12 items-center justify-center gap-2 rounded-paper border border-line lift bg-card px-3 py-2 font-bold transition hover:border-edge"
            >
              <Icon size={18} className="shrink-0 text-tone-text" aria-hidden /> {label}
            </Link>
          ))}
        </div>
      </div>

      <JournalFilters q={q} mood={mood} view={view} />

      {entries.length === 0 ? (
        <div className="mt-6">
          {q || mood ? (
            <EmptyState icon="ui-search" title="No entries match">
              Try a different word or mood.
            </EmptyState>
          ) : (
            <EmptyState icon="ui-journal" title="Your journal is waiting">
              Every story starts with a single line. How was today?
            </EmptyState>
          )}
        </div>
      ) : view === "calendar" ? (
        <div className="mt-5">
          <JournalCalendar entries={entries.map((e) => ({ date: e.entry_date, mood: e.mood }))} today={today} />
        </div>
      ) : (
        <ol className="stagger mt-5 space-y-3">
          {entries.map((e) => {
            const m = moodInfo(e.mood);
            return (
              <li key={e.id}>
                <Morph name={`day-${e.entry_date}`}>
                <Link
                  href={`/journal/${e.entry_date}`}
                  className="flex gap-3 rounded-paper border border-line lift bg-card p-4 transition hover:border-edge"
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-paper text-2xl"
                    style={{ background: m ? `${m.color}66` : "var(--soft)" }}
                  >
                    {m ? <m.Icon size={22} aria-hidden /> : <PenLine size={22} aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-display text-lg font-bold">
                        {e.entry_date === today
                          ? "Today"
                          : formatDate(e.entry_date, {
                              weekday: "long",
                              month: "short",
                              day: "numeric",
                              year: e.entry_date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
                            })}
                      </span>
                      {e.counts_for_streak ? (
                        <span title="Counted toward your streak">
                          <Flame size={14} className="fill-accent text-primary-text" aria-label="Counted toward your streak" />
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-ink-soft">
                      {plainSnippet(e.card ? cardPreview(e.content) : e.content) || <em>Just a mood today.</em>}
                    </span>
                    {e.feelings.length ? (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {e.feelings.map((f) => (
                          <span key={f} className="rounded-full bg-tone-soft px-2 py-0.5 text-xs font-bold">
                            {f}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  {isCardKey(e.card) && e.card_data?.done ? <Sticker card={e.card} size={48} className="shrink-0 rotate-6" /> : null}
                </Link>
                </Morph>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
