// Journal cards: ten playful ways to write about a day, dealt by mood.
//
// Keys are stored in `journal_entries.card`, so treat them as a schema. The raw
// answers live in `card_data`; `cardToText` turns them into the plain text that
// goes into `content`, which search, previews and Year in Pixels read.

export const CARD_KEYS = [
  "bury_or_keep",
  "weather_report",
  "lost_found",
  "this_or_that",
  "pip_wrong",
  "receipt",
  "forbidden_word",
  "ticket_stub",
  "movie_title",
  "chain_letter",
] as const;
export type CardKey = (typeof CARD_KEYS)[number];

export type CardItem = { text: string; mark: string };
export type CardData = { fields: Record<string, string>; items: CardItem[]; done: boolean };

export type CardField = {
  key: string;
  label: string;
  placeholder?: string;
  /** Shown as a text area. */
  long?: boolean;
  /** Shown as a row of choices instead of a text box. */
  choices?: readonly string[];
  optional?: boolean;
};

export type CardDef = {
  key: CardKey;
  name: string;
  /** One line on the face of the card. */
  blurb: string;
  fields: CardField[];
};

export const MAX_ITEMS = 8;
export const FIELD_MAX = 2000;
export const ITEM_MAX = 200;
export const MARK_MAX = 60;

export const SKIES = ["Sunny", "Partly cloudy", "Overcast", "Rain", "Storm", "Fog"] as const;
export const GENRES = ["Comedy", "Drama", "Adventure", "Mystery", "Romance", "Documentary"] as const;

export const CARDS: CardDef[] = [
  {
    key: "bury_or_keep",
    name: "Bury or Keep",
    blurb: "List what happened. Bury what you'd rather not carry.",
    fields: [],
  },
  {
    key: "weather_report",
    name: "Weather Report",
    blurb: "Report your feelings as if they were the weather.",
    fields: [
      { key: "sky", label: "The sky today", choices: SKIES },
      { key: "report", label: "The full report", placeholder: "Heavy fog until lunch, then one good phone call.", long: true },
      { key: "tomorrow", label: "Tomorrow's outlook", placeholder: "Light wind, an early night", optional: true },
    ],
  },
  {
    key: "lost_found",
    name: "Lost & Found",
    blurb: "Something went missing today. File a report.",
    fields: [
      { key: "lost", label: "Lost", placeholder: "My patience" },
      { key: "seen", label: "Last seen", placeholder: "3 PM, in a meeting" },
      { key: "found", label: "Found instead", placeholder: "A quiet bench outside", optional: true },
    ],
  },
  {
    key: "this_or_that",
    name: "This or That",
    blurb: "Five quick picks. No writing needed.",
    fields: [{ key: "note", label: "Anything to add?", placeholder: "One line is plenty", optional: true }],
  },
  {
    key: "pip_wrong",
    name: "{pet} Gets It Wrong",
    blurb: "{pet} has a theory about your day. Set the record straight.",
    fields: [{ key: "truth", label: "What really happened", placeholder: "There was no goose. There was a deadline.", long: true }],
  },
  {
    key: "receipt",
    name: "Receipt",
    blurb: "Itemize the day, and what each part cost you.",
    fields: [{ key: "total", label: "Total", placeholder: "Worth it" }],
  },
  {
    key: "forbidden_word",
    name: "Forbidden Word",
    blurb: "Tell the day without using one very handy word.",
    fields: [{ key: "story", label: "Your day", placeholder: "Find another way to say it", long: true }],
  },
  {
    key: "ticket_stub",
    name: "Ticket Stub",
    blurb: "Admit one: turn today into a ticket worth keeping.",
    fields: [
      { key: "event", label: "Event", placeholder: "Dinner on the roof" },
      { key: "venue", label: "Venue", placeholder: "Dina's place" },
      { key: "seat", label: "Seat", placeholder: "Closest to the food", optional: true },
      { key: "stars", label: "Rating out of 5", choices: ["1", "2", "3", "4", "5"] },
      { key: "memory", label: "What to remember", placeholder: "Nobody checked their phone.", long: true, optional: true },
    ],
  },
  {
    key: "movie_title",
    name: "Movie Title",
    blurb: "If today were a film, what would the poster say?",
    fields: [
      { key: "title", label: "Title", placeholder: "The Longest Tuesday" },
      { key: "genre", label: "Genre", choices: GENRES },
      { key: "plot", label: "The plot", placeholder: "One person, two buses, and a cake that must survive.", long: true },
    ],
  },
  {
    key: "chain_letter",
    name: "Chain Letter",
    blurb: "Answer a question from your past self, then leave a new one.",
    fields: [
      { key: "answer", label: "Your answer", long: true },
      { key: "question", label: "A question for next time", placeholder: "Did you ever call her back?" },
    ],
  },
];

export function isCardKey(v: unknown): v is CardKey {
  return (CARD_KEYS as readonly unknown[]).includes(v);
}

export function cardDef(key: CardKey): CardDef {
  return CARDS.find((c) => c.key === key)!;
}

/** Card copy mentions the mascot by the name its owner chose. */
export function withPet(text: string, petName: string): string {
  return text.replaceAll("{pet}", petName);
}

// ── Dealing ────────────────────────────────────────────────

const DECKS: Record<"low" | "middle" | "high", CardKey[]> = {
  low: ["bury_or_keep", "weather_report", "lost_found", "this_or_that"],
  middle: ["pip_wrong", "receipt", "forbidden_word", "this_or_that"],
  high: ["ticket_stub", "movie_title", "chain_letter", "receipt"],
};

export function deckFor(mood: number): CardKey[] {
  return mood <= 2 ? DECKS.low : mood === 3 ? DECKS.middle : DECKS.high;
}

/** Days since the epoch: changes daily and is the same on server and client. */
function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
}

function pick<T>(list: readonly T[], date: string): T {
  return list[dayNumber(date) % list.length];
}

/** Three cards for a mood. A new day or another round leaves a different card out. */
export function dealCards(mood: number, date: string, round = 0): CardKey[] {
  const deck = deckFor(mood);
  const start = (dayNumber(date) + round) % deck.length;
  return [0, 1, 2].map((i) => deck[(start + i) % deck.length]);
}

const GUESSES = [
  "You fought a goose today, and the goose won.",
  "You were secretly crowned mayor of a very small town.",
  "You spent the whole day teaching a pigeon to read.",
  "You found a door in the kitchen that wasn't there before.",
  "You ate soup with a fork, on purpose, for hours.",
  "You were late because you stopped to argue with a cloud.",
  "You won a staring contest against a statue.",
  "You buried 400 acorns and forgot where. Wait, that was me.",
  "You joined a band. You play the spoons.",
];
const FORBIDDEN = ["tired", "busy", "good", "work", "really", "fine", "just", "very"];
const PAIRS = [
  ["Stayed in", "Went out"],
  ["Coffee", "Tea"],
  ["Talked a lot", "Mostly listened"],
  ["Slow day", "Fast day"],
  ["Followed the plan", "Made it up"],
  ["Alone time", "People time"],
  ["Head", "Heart"],
  ["Proper meal", "Snacks"],
  ["Said yes", "Said no"],
  ["Early start", "Late start"],
  ["Loud", "Quiet"],
] as const;
const FIRST_QUESTION = "What do you hope is different the next time you open this card?";
const SEP = " / ";

export function pairOptions(item: CardItem): string[] {
  return item.text.split(SEP);
}

/** A blank card, with the parts that are set for the writer already filled in. */
export function newCardData(key: CardKey, date: string, pastQuestion?: string | null): CardData {
  const blank = (): CardItem => ({ text: "", mark: "" });
  const data: CardData = { fields: {}, items: [], done: false };
  if (key === "bury_or_keep") data.items = [{ text: "", mark: "keep" }, { text: "", mark: "keep" }];
  if (key === "receipt") data.items = [blank(), blank()];
  if (key === "pip_wrong") data.fields.guess = pick(GUESSES, date);
  if (key === "forbidden_word") data.fields.word = pick(FORBIDDEN, date);
  if (key === "chain_letter") data.fields.asked = pastQuestion?.trim() || FIRST_QUESTION;
  if (key === "this_or_that") {
    const start = dayNumber(date) % PAIRS.length;
    data.items = [0, 1, 2, 3, 4].map((i) => ({ text: PAIRS[(start + i) % PAIRS.length].join(SEP), mark: "" }));
  }
  return data;
}

// ── Reading a card ─────────────────────────────────────────

const val = (d: CardData, k: string) => (d.fields[k] ?? "").trim();
const filled = (d: CardData) => d.items.filter((i) => i.text.trim());

/** Has the writer put anything of their own on the card? */
export function hasAnswers(key: CardKey, d: CardData): boolean {
  if (cardDef(key).fields.some((f) => val(d, f.key))) return true;
  return key === "this_or_that" ? d.items.some((i) => i.mark) : filled(d).length > 0;
}

/** What still has to be filled in before the card can go on the page, or null when ready. */
export function missingPart(key: CardKey, d: CardData): string | null {
  if (key === "this_or_that" && !(d.items.length && d.items.every((i) => i.mark))) return "Make all five picks";
  if ((key === "bury_or_keep" || key === "receipt") && !filled(d).length) return "Add at least one line";
  const field = cardDef(key).fields.find((f) => !f.optional && !val(d, f.key));
  return field ? `Fill in "${field.label}"` : null;
}

export function usesWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return Boolean(word) && new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, "iu").test(text);
}

/** The plain-text version of a card. Empty until the writer adds something. */
export function cardToText(key: CardKey, d: CardData): string {
  if (!hasAnswers(key, d)) return "";
  const lines: string[] = [];
  const add = (label: string, text: string) => text && lines.push(`**${label}:** ${text}`);
  const list = (items: string[]) => items.forEach((t) => lines.push(`- ${t}`));

  if (key === "bury_or_keep") {
    const keep = filled(d).filter((i) => i.mark !== "bury");
    const bury = filled(d).filter((i) => i.mark === "bury");
    if (keep.length) lines.push("**Kept:**");
    list(keep.map((i) => i.text.trim()));
    if (bury.length) lines.push("**Buried:**");
    list(bury.map((i) => i.text.trim()));
  } else if (key === "receipt") {
    list(filled(d).map((i) => (i.mark.trim() ? `${i.text.trim()}: ${i.mark.trim()}` : i.text.trim())));
  } else if (key === "this_or_that") {
    list(d.items.filter((i) => i.mark).map((i) => i.mark));
  } else if (key === "pip_wrong") {
    add("The theory", val(d, "guess"));
  } else if (key === "forbidden_word") {
    add("Forbidden word", val(d, "word"));
  } else if (key === "chain_letter") {
    add("Asked", val(d, "asked"));
  }
  for (const f of cardDef(key).fields) add(f.label.replace(/\?$/, ""), val(d, f.key));
  return lines.join("\n");
}

/** A card's lines run together in a one-line preview, so mark where each one ends. */
export function cardPreview(content: string): string {
  return content.replace(/:\*\*\n- /g, ":** ").replace(/^- /, "").replace(/\n(- )?/g, " · ");
}
