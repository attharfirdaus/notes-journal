import type { Metadata } from "next";
import Link from "@/components/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MoodMix } from "@/components/mood-mix";
import { FindArt, Sticker } from "@/components/sticker-art";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { cardDef, cardPreview, isCardKey, withPet } from "@/lib/cards";
import { findByKey } from "@/lib/finds";
import { plainSnippet } from "@/lib/markdown";
import { buildRecap, daysInMonth, parseMonth, shiftMonth, type RecapEntry } from "@/lib/recap";
import { createClient } from "@/lib/supabase/server";
import { formatDate, todayInTz, zonedToIso } from "@/lib/time";

export const metadata: Metadata = { title: "Monthly recap" };

const monthName = (month: string) => formatDate(`${month}-01`, { weekday: undefined, day: undefined, month: "long", year: "numeric" });

function MonthLink({ month, label, disabled, children }: { month: string; label: string; disabled?: boolean; children: ReactNode }) {
  const cls = "inline-flex h-11 w-11 items-center justify-center rounded-btn";
  if (disabled) return <span className={cls} aria-hidden />;
  return (
    <Link href={`/journal/recap?month=${month}`} aria-label={label} className={`${cls} text-ink-soft transition hover:bg-soft hover:text-ink`}>
      {children}
    </Link>
  );
}

export default async function RecapPage({ searchParams }: PageProps<"/journal/recap">) {
  const [profile, sp, supabase] = await Promise.all([requireProfile(), searchParams, createClient()]);
  const today = todayInTz(profile.timezone);
  const month = parseMonth(sp.month, today);
  const next = shiftMonth(month, 1);
  const isCurrent = month === today.slice(0, 7);
  const startOf = (m: string) => zonedToIso(profile.timezone, Number(m.slice(0, 4)), Number(m.slice(5)), 1);

  const [entries, sessions] = await Promise.all([
    supabase
      .from("journal_entries")
      .select("entry_date,content,mood,feelings,card,card_data")
      .gte("entry_date", `${month}-01`)
      .lt("entry_date", `${next}-01`)
      .order("entry_date"),
    supabase
      .from("focus_sessions")
      .select("duration_min,found_item")
      .eq("completed", true)
      .gte("started_at", startOf(month))
      .lt("started_at", startOf(next)),
  ]);
  const error = entries.error ?? sessions.error;
  if (error) throw new Error(error.message);

  const recap = buildRecap((entries.data ?? []) as RecapEntry[]);
  const focus = sessions.data ?? [];
  const minutes = focus.reduce((sum, s) => sum + s.duration_min, 0);
  const finds = [...new Set(focus.map((s) => s.found_item))].flatMap((k) => findByKey(k) ?? []);
  const cards = recap.cards.flatMap(([key, n]) => (isCardKey(key) ? [{ key, n }] : []));
  const best = recap.highlight;
  const outOf = isCurrent ? Number(today.slice(8)) : daysInMonth(month);
  const time = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/journal"
        className="mb-3 inline-flex items-center gap-1 rounded-paper px-2 py-1.5 text-sm font-bold text-ink-soft hover:bg-soft hover:text-ink pointer-coarse:min-h-11"
      >
        <ChevronLeft size={18} aria-hidden /> Journal
      </Link>
      <PageHeader title="Monthly recap">
        <nav aria-label="Month" className="flex items-center gap-1">
          <MonthLink month={shiftMonth(month, -1)} label="Previous month"><ChevronLeft aria-hidden /></MonthLink>
          <span className="min-w-36 text-center font-display text-lg font-bold">{monthName(month)}</span>
          <MonthLink month={next} label="Next month" disabled={isCurrent}><ChevronRight aria-hidden /></MonthLink>
        </nav>
      </PageHeader>

      {recap.days === 0 && focus.length === 0 ? (
        <EmptyState icon="ui-journal" title={isCurrent ? "This month is still blank" : "Nothing from this month"}>
          {isCurrent ? (
            <>
              <Link href="/journal/today" className="font-bold text-primary-text underline underline-offset-2">Write today&apos;s page</Link>{" "}
              and the recap starts filling in.
            </>
          ) : (
            "No journal pages or focus sessions were saved."
          )}
        </EmptyState>
      ) : (
        <div key={month} className="stagger space-y-8">
          <section className="tape rounded-paper border border-line bg-card p-5 pt-8 sm:p-8">
            <p className="font-display text-3xl font-bold leading-tight sm:text-4xl">
              You wrote on {recap.days} of {outOf} day{outOf === 1 ? "" : "s"}
              {isCurrent ? " so far" : ""}.
            </p>
            {best ? (
              <Link
                href={`/journal/${best.entry_date}`}
                className="mt-5 block rounded-paper bg-tone-soft p-4 transition hover:brightness-95"
              >
                <span className="block text-sm font-bold text-ink-soft">
                  A page worth rereading, {formatDate(best.entry_date, { weekday: "long", month: "long" })}
                </span>
                <span className="hand mt-1 block break-words text-ink">{plainSnippet(best.card ? cardPreview(best.content) : best.content, 180)}</span>
              </Link>
            ) : null}
          </section>

          {recap.moods.size ? (
            <section>
              <h2 className="mb-3 font-display text-xl font-bold">Days by mood</h2>
              <MoodMix counts={recap.moods} />
            </section>
          ) : null}

          {recap.feelings.length ? (
            <section>
              <h2 className="mb-2 font-display text-xl font-bold">What you felt most</h2>
              <ul className="stagger flex flex-wrap items-baseline gap-x-5 gap-y-1">
                {recap.feelings.map(([name, n], i) => (
                  <li key={name} className={i === 0 ? "font-display text-3xl font-bold" : "text-lg font-bold"}>
                    {name} <span className="font-sans text-sm font-bold text-ink-soft">{n} day{n === 1 ? "" : "s"}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {cards.length ? (
            <section>
              <h2 className="mb-3 font-display text-xl font-bold">Stickers on the pages</h2>
              <ul className="stagger flex flex-wrap gap-4">
                {cards.map(({ key, n }) => (
                  <li key={key} className="w-24 text-center">
                    <Sticker card={key} size={72} className="sway mx-auto" />
                    <span className="mt-1 block text-sm font-bold leading-tight">{withPet(cardDef(key).name, profile.pet_name)}</span>
                    {n > 1 ? <span className="text-sm text-ink-soft">{n} times</span> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {focus.length ? (
            <section>
              <h2 className="mb-2 font-display text-xl font-bold">Focus</h2>
              <p>
                {time} over {focus.length} session{focus.length === 1 ? "" : "s"}.
                {finds.length ? ` ${profile.pet_name} brought home:` : ""}
              </p>
              {finds.length ? (
                <ul className="stagger mt-3 flex flex-wrap gap-4">
                  {finds.map((f) => (
                    <li key={f.key} className="w-20 text-center text-sm font-bold leading-tight">
                      <FindArt item={f.key} size={56} className="sway mx-auto mb-1" />
                      {f.name}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
