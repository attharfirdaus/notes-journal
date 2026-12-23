// What the mascot can bring home from a focus session. Keys are stored in
// `focus_sessions.found_item`, so treat them as a schema.

export type FindPlace = "edge" | "deep" | "ruins" | "rare";
export type Find = { key: string; name: string; place: FindPlace };

export const PLACES: Record<FindPlace, { name: string; hint: string }> = {
  edge: { name: "Forest edge", hint: "10 minutes or more" },
  deep: { name: "Deep forest", hint: "25 minutes or more" },
  ruins: { name: "Old ruins", hint: "45 minutes or more" },
  rare: { name: "Rare finds", hint: "Any trip, with luck" },
};

export const FINDS: Find[] = [
  { key: "maple_leaf", name: "Maple leaf", place: "edge" },
  { key: "blue_feather", name: "Blue feather", place: "edge" },
  { key: "pine_cone", name: "Pine cone", place: "edge" },
  { key: "smooth_stone", name: "Smooth stone", place: "edge" },
  { key: "old_button", name: "Old button", place: "deep" },
  { key: "red_mushroom", name: "Red mushroom", place: "deep" },
  { key: "rusty_key", name: "Rusty key", place: "deep" },
  { key: "snail_shell", name: "Snail shell", place: "deep" },
  { key: "ancient_coin", name: "Ancient coin", place: "ruins" },
  { key: "broken_compass", name: "Broken compass", place: "ruins" },
  { key: "unsigned_letter", name: "Unsigned letter", place: "ruins" },
  { key: "little_bell", name: "Little bell", place: "ruins" },
  { key: "golden_acorn", name: "Golden acorn", place: "rare" },
  { key: "star_fragment", name: "Star fragment", place: "rare" },
  { key: "torn_map", name: "Torn map", place: "rare" },
  { key: "squirrel_portrait", name: "Mysterious portrait", place: "rare" },
];

/** Durations are adjustable, so without a floor one-minute sessions would fill the shelf. */
export const MIN_TRIP_MINUTES = 10;
const RARE_CHANCE = 0.08;

export function findByKey(key: string | null | undefined): Find | null {
  return FINDS.find((f) => f.key === key) ?? null;
}

/** The furthest place a session of this length reaches, or null when it is too short for a trip. */
export function placeFor(minutes: number): Exclude<FindPlace, "rare"> | null {
  if (minutes >= 45) return "ruins";
  if (minutes >= 25) return "deep";
  return minutes >= MIN_TRIP_MINUTES ? "edge" : null;
}

/** Things not owned yet come first, so the shelf fills before repeats begin. */
export function pickFind(minutes: number, owned: ReadonlySet<string>, rand: () => number = Math.random): string | null {
  const place = placeFor(minutes);
  if (!place) return null;
  const rare = rand() < RARE_CHANCE;
  const reach: FindPlace[] = rare
    ? ["rare"]
    : place === "ruins" ? ["edge", "deep", "ruins"] : place === "deep" ? ["edge", "deep"] : ["edge"];
  const all = FINDS.filter((f) => reach.includes(f.place));
  const fresh = all.filter((f) => !owned.has(f.key));
  // The furthest place is why someone sat down for a long session, so it goes first.
  const furthest = fresh.filter((f) => f.place === place);
  const pool = furthest.length ? furthest : fresh.length ? fresh : all;
  return pool[Math.floor(rand() * pool.length)].key;
}

const DIG_MS = 9000;

/** Where the mascot is on its trip: seconds of walking away from home, and what it is doing there. */
export function tripAt(left: number, total: number): { away: number; phase: "out" | "dig" | "back" } {
  const gone = Math.max(0, Math.min(total, total - left));
  const walk = (total - DIG_MS) / 2;
  if (gone < walk) return { away: gone / 1000, phase: "out" };
  if (gone <= walk + DIG_MS) return { away: walk / 1000, phase: "dig" };
  return { away: (total - gone) / 1000, phase: "back" };
}
