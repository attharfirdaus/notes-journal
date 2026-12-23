import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronLeft } from "lucide-react";
import { Sticker } from "@/components/sticker-art";
import { PageHeader } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { CARDS, deckFor, withPet } from "@/lib/cards";
import { MOODS } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Sticker album" };

export default async function StickersPage() {
  const supabase = await createClient();
  const [profile, { data, error }] = await Promise.all([
    requireProfile(),
    supabase
      .from("journal_entries")
      .select("card,entry_date")
      .not("card", "is", null)
      .eq("card_data->>done", "true")
      .order("entry_date", { ascending: false }),
  ]);
  if (error) throw new Error(error.message);

  // Newest first, so the first date of a list is the latest page with that sticker.
  const pages = new Map<string, string[]>();
  data.forEach((e) => pages.set(e.card, [...(pages.get(e.card) ?? []), e.entry_date]));
  const found = CARDS.filter((c) => pages.has(c.key)).length;

  return (
    <div>
      <Link
        href="/journal"
        className="mb-3 inline-flex items-center gap-1 rounded-paper px-2 py-1.5 text-sm font-bold text-ink-soft hover:bg-soft hover:text-ink pointer-coarse:min-h-11"
      >
        <ChevronLeft size={18} aria-hidden /> Journal
      </Link>
      <PageHeader title="Sticker album">
        <p className="font-bold text-ink-soft">
          {found} of {CARDS.length} collected
        </p>
      </PageHeader>

      <div className="tape rounded-paper border border-line bg-card p-4 pt-8 sm:p-8">
        {found === 0 ? (
          <p className="hand mb-6 text-center text-ink">Empty, for now. Finish a journal card and its sticker lands here.</p>
        ) : null}
        <ul className="stagger grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
          {CARDS.map((c) => {
            const dates = pages.get(c.key);
            const moods = MOODS.filter((m) => deckFor(m.value).includes(c.key)).map((m) => m.label);
            const name = <span className="mt-2 block font-display text-base font-bold leading-tight">{withPet(c.name, profile.pet_name)}</span>;
            return (
              <li key={c.key} className="text-center">
                {dates ? (
                  <Link href={`/journal/${dates[0]}`} className="block rounded-paper p-2 transition hover:bg-soft">
                    <Sticker card={c.key} size={88} className="sway mx-auto" />
                    {name}
                    <span className="mt-0.5 block text-sm text-ink-soft">
                      {dates.length === 1 ? "On" : `${dates.length} pages, last`} {formatDate(dates[0], { weekday: undefined })}
                    </span>
                  </Link>
                ) : (
                  <div className="p-2">
                    <Sticker card={c.key} size={88} missing className="mx-auto" />
                    {name}
                    <span className="mt-0.5 block text-sm text-ink-soft">Dealt on {moods.join(", ")} days</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        Any card can be used on any day: open today&apos;s page and choose &quot;See all ten&quot;.
      </p>
    </div>
  );
}
