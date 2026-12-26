import { expect, it } from "vitest";
import { turnTo } from "@/components/page-motion";

it("turns pages in the order of the menu", () => {
  expect(turnTo("/home", "/journal")).toBeUndefined();
  expect(turnTo("/journal", "/journal/2026-12-17?from=list")).toBeUndefined();
  expect(turnTo("/journal/2026-12-17", "/focus")).toBeUndefined();
  expect(turnTo("/journal", "/home")).toEqual(["turn-back"]);
  expect(turnTo("/journal/2026-12-17", "/journal")).toEqual(["turn-back"]);
  expect(turnTo("/focus", "/journal/today")).toEqual(["turn-back"]);
});
