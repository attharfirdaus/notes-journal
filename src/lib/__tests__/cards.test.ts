import { describe, expect, it } from "vitest";
import { CARDS, CARD_KEYS, cardPreview, cardToText, dealCards, deckFor, hasAnswers, missingPart, newCardData, usesWord } from "../cards";

describe("cards", () => {
  it("deals three different cards from the mood's deck, changing with the round", () => {
    for (const mood of [1, 2, 3, 4, 5]) {
      const hand = dealCards(mood, "2026-12-23");
      expect(new Set(hand).size).toBe(3);
      expect(hand.every((k) => deckFor(mood).includes(k))).toBe(true);
      expect([...dealCards(mood, "2026-12-23", 1)].sort()).not.toEqual([...hand].sort());
    }
  });

  it("puts every card in some deck", () => {
    const dealt = new Set([1, 3, 5].flatMap(deckFor));
    expect([...dealt].sort()).toEqual([...CARD_KEYS].sort());
    expect(CARDS.map((c) => c.key)).toEqual([...CARD_KEYS]);
  });

  it("treats a blank card as empty and unfinished", () => {
    for (const key of CARD_KEYS) {
      const blank = newCardData(key, "2026-12-23");
      expect(hasAnswers(key, blank)).toBe(false);
      expect(cardToText(key, blank)).toBe("");
      expect(missingPart(key, blank)).not.toBeNull();
    }
  });

  it("separates what was kept from what was buried", () => {
    const d = newCardData("bury_or_keep", "2026-12-23");
    d.items = [{ text: "the argument", mark: "bury" }, { text: "warm soup", mark: "keep" }, { text: " ", mark: "keep" }];
    expect(missingPart("bury_or_keep", d)).toBeNull();
    expect(cardToText("bury_or_keep", d)).toBe("**Kept:**\n- warm soup\n**Buried:**\n- the argument");
    expect(cardPreview(cardToText("bury_or_keep", d))).toBe("**Kept:** warm soup · **Buried:** the argument");
  });

  it("carries the past question into a chain letter", () => {
    expect(newCardData("chain_letter", "2026-12-23", "Did you call?").fields.asked).toBe("Did you call?");
    expect(newCardData("chain_letter", "2026-12-23", " ").fields.asked).toBeTruthy();
  });

  it("spots the forbidden word only as a whole word", () => {
    expect(usesWord("So TIRED.", "tired")).toBe(true);
    expect(usesWord("Goodbye", "good")).toBe(false);
    expect(usesWord("anything", "")).toBe(false);
  });
});
