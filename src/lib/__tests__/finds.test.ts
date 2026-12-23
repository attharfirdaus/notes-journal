import { describe, expect, it } from "vitest";
import { FINDS, findByKey, pickFind, placeFor, tripAt } from "../finds";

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

  it("walks out, digs at half time and is home when the timer ends", () => {
    const total = 25 * 60000;
    expect(tripAt(total, total)).toEqual({ away: 0, phase: "out" });
    expect(tripAt(total / 2, total)).toEqual({ away: (total - 9000) / 2000, phase: "dig" });
    expect(tripAt(60000, total)).toEqual({ away: 60, phase: "back" });
    expect(tripAt(0, total).away).toBe(0);
    // A tick that arrives late must not walk past the front door.
    expect(tripAt(-5000, total).away).toBe(0);
  });
});
