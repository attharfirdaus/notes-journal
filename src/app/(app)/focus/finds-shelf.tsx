import { FindArt } from "@/components/sticker-art";
import { FINDS, PLACES, type FindPlace } from "@/lib/finds";
import { formatDate } from "@/lib/time";

export type FoundItem = { key: string; date: string; minutes: number };

/** Everything the mascot has carried home. `found` is newest first. */
export function FindsShelf({ found, petName }: { found: FoundItem[]; petName: string }) {
  const byKey = new Map<string, FoundItem[]>();
  found.forEach((f) => byKey.set(f.key, [...(byKey.get(f.key) ?? []), f]));

  return (
    <section className="reveal mt-8" aria-labelledby="finds">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="finds" className="font-display text-xl font-bold">{petName}&apos;s finds</h2>
        <p className="text-sm font-bold text-ink-soft">
          {byKey.size} of {FINDS.length} found
        </p>
      </div>
      <p className="mb-4 text-sm text-ink-soft">
        {petName} heads out when you start a focus session and brings something back when you finish it. Longer sessions reach further.
      </p>
      <div className="grid gap-x-8 gap-y-6 rounded-paper border border-line bg-card p-4 sm:p-6 lg:grid-cols-2">
        {(Object.keys(PLACES) as FindPlace[]).map((place) => (
          <div key={place}>
            <h3 className="font-bold">
              {PLACES[place].name} <span className="text-sm font-semibold text-ink-soft">{PLACES[place].hint}</span>
            </h3>
            <ul className="stagger mt-2 grid grid-cols-4 gap-2 sm:gap-3">
              {FINDS.filter((f) => f.place === place).map((f) => {
                const mine = byKey.get(f.key);
                return (
                  <li key={f.key} className="text-center text-xs leading-tight">
                    {mine ? (
                      <>
                        <FindArt item={f.key} size={56} className="sway mx-auto" />
                        <span className="mt-1.5 block font-bold">{f.name}</span>
                        <span className="mt-0.5 block text-ink-soft">
                          {formatDate(mine[0].date, { weekday: undefined })}, {mine[0].minutes} min
                          {mine.length > 1 ? ` (${mine.length} in all)` : ""}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="mx-auto block h-14 w-14 rounded-paper border border-dashed border-edge" aria-hidden />
                        <span className="sr-only">Not found yet</span>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
