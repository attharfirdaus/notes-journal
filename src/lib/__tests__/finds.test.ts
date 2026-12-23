import { describe, expect, it } from "vitest";
import { FINDS, findByKey, pickFind, placeFor } from "../finds";

const seq = (...xs: number[]) => () => xs.shift() ?? 0.5;

describe("finds", () => {
  it("needs ten minutes for a trip", () => {
    expect(placeFor(9)).toBeNull();
    expect(pickFind(9, new Set())).toBeNull();
    expect([placeFor(10), placeFor(25), placeFor(45)]).toEqual(["edge", "deep", "ruins"]);
  });

  it("brings something new from the furthest place first", () => {
    expect(findByKey(pickFind(25, new Set(), seq(0.5, 0)))!.place).toBe("deep");
    const deep = new Set(FINDS.filter((f) => f.place === "deep").map((f) => f.key));
    expect(findByKey(pickFind(25, deep, seq(0.5, 0)))!.place).toBe("edge");
  });

  it("is occasionally rare, and repeats once everything is owned", () => {
    expect(findByKey(pickFind(10, new Set(), seq(0.01, 0)))!.place).toBe("rare");
    const all = new Set(FINDS.map((f) => f.key));
    expect(findByKey(pickFind(10, all, seq(0.5, 0.99)))!.place).toBe("edge");
  });
});
