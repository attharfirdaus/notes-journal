import { describe, expect, it } from "vitest";
import { buildRecap, daysInMonth, parseMonth, shiftMonth, type RecapEntry } from "../recap";

const entry = (p: Partial<RecapEntry>): RecapEntry => ({
  entry_date: "2026-12-01", content: "", mood: null, feelings: [], card: null, card_data: null, ...p,
});

describe("recap", () => {
  it("falls back to the current month", () => {
    expect(parseMonth("2026-11", "2026-12-23")).toBe("2026-11");
    for (const bad of ["2027-01", "2026-13", "x", undefined]) expect(parseMonth(bad, "2026-12-23")).toBe("2026-12");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(daysInMonth("2028-02")).toBe(29);
  });

  it("counts moods, feelings and finished cards, and picks a highlight", () => {
    const r = buildRecap([
      entry({ mood: 5, content: "short", feelings: ["calm"] }),
      entry({ mood: 5, content: "a longer one", feelings: ["proud", "calm"], card: "receipt", card_data: { fields: {}, items: [], done: true } }),
      entry({ mood: 1, content: "the longest text of them all", card: "receipt", card_data: { fields: {}, items: [], done: false } }),
    ]);
    expect(r.days).toBe(3);
    expect(r.moods.get(5)).toBe(2);
    expect(r.feelings).toEqual([["calm", 2], ["proud", 1]]);
    expect(r.cards).toEqual([["receipt", 1]]);
    expect(r.highlight?.content).toBe("a longer one");
    expect(buildRecap([entry({ mood: 2, content: "x" })]).highlight).toBeNull();
  });
});
