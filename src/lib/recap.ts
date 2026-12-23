import type { CardData } from "./cards";
import type { JournalEntry } from "./types";

export type RecapEntry = Pick<JournalEntry, "entry_date" | "content" | "mood" | "feelings" | "card"> & {
  card_data: CardData | null;
};

/** `?month=` when it is a real month up to the current one, otherwise the current month. */
export function parseMonth(value: unknown, today: string): string {
  const current = today.slice(0, 7);
  return typeof value === "string" && /^2\d{3}-(0[1-9]|1[0-2])$/.test(value) && value <= current ? value : current;
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Counts, biggest first; ties keep the order they first appeared in. */
function tally<T>(values: T[]): [T, number][] {
  const counts = new Map<T, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export function buildRecap(entries: RecapEntry[]) {
  const stuck = entries.filter((e) => e.card && e.card_data?.done);
  // The page worth rereading: the best mood of the month, then the most written.
  const highlight =
    entries
      .filter((e) => (e.mood ?? 0) >= 4 && e.content.trim())
      .sort((a, b) => b.mood! - a.mood! || b.content.length - a.content.length)[0] ?? null;
  return {
    days: entries.length,
    moods: new Map(tally(entries.flatMap((e) => (e.mood ? [e.mood] : [])))),
    feelings: tally(entries.flatMap((e) => e.feelings)).slice(0, 5),
    cards: tally(stuck.map((e) => e.card!)),
    highlight,
  };
}
