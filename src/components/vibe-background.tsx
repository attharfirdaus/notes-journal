"use client";

import { Leaf } from "lucide-react";

import { useMemo } from "react";
import type { Vibe } from "@/lib/types";

// Deterministic pseudo-random so server and client render identical markup.
function seeded(n: number) {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  // Rounded, because the browser shortens long decimals and React then reports a mismatch.
  return Math.round((x - Math.floor(x)) * 1000) / 1000;
}

// Three in five keep the theme's own color, the companions share the rest.
const TINTS = ["--primary", "--second", "--primary", "--accent", "--primary"];

export function VibeBackground({ vibe }: { vibe: Vibe }) {
  const particles = useMemo(() => {
    const count = vibe === "rain" ? 40 : vibe === "stars" ? 36 : 16;
    return Array.from({ length: count }, (_, i) => ({
      left: seeded(i + 1) * 100,
      top: seeded(i + 101) * 100,
      delay: seeded(i + 201) * (vibe === "rain" ? 2 : 14),
      duration: vibe === "rain" ? 0.9 + seeded(i + 301) * 0.8 : 12 + seeded(i + 301) * 14,
      size: 0.5 + seeded(i + 401),
      dx: (seeded(i + 501) - 0.5) * 120,
    }));
  }, [vibe]);

  if (vibe === "none") return null;

  return (
    <div className="vibe-layer" aria-hidden>
      {particles.map((p, i) => {
        const tint = `var(${TINTS[i % TINTS.length]})`;
        const base = {
          left: `${p.left}%`,
          animationDelay: `-${p.delay}s`,
          animationDuration: `${p.duration}s`,
        } as React.CSSProperties;
        const vars = { "--dx": `${p.dx}px`, "--s": p.size, "--rot": `${p.dx * 4}deg` } as React.CSSProperties;
        switch (vibe) {
          case "bubbles":
            return (
              <span
                key={i}
                className="vibe-particle rounded-full border-2"
                style={{
                  ...base,
                  ...vars,
                  width: 18 + p.size * 26,
                  height: 18 + p.size * 26,
                  borderColor: `color-mix(in oklab, ${tint} 45%, transparent)`,
                  background: `color-mix(in oklab, ${tint} 10%, transparent)`,
                  animationName: "vibe-rise",
                  animationTimingFunction: "linear",
                  animationIterationCount: "infinite",
                }}
              />
            );
          case "leaves":
            return (
              <span
                key={i}
                className="vibe-particle select-none"
                style={{
                  ...base,
                  ...vars,
                  color: tint,
                  opacity: 0.55,
                  animationName: "vibe-fall",
                  animationTimingFunction: "linear",
                  animationIterationCount: "infinite",
                }}
              >
                <Leaf size={14 + p.size * 14} aria-hidden />
              </span>
            );
          case "stars":
            return (
              <span
                key={i}
                className="vibe-particle rounded-full"
                style={{
                  left: `${p.left}%`,
                  top: `${p.top}%`,
                  width: 2 + p.size * 3,
                  height: 2 + p.size * 3,
                  background: tint,
                  boxShadow: `0 0 8px ${tint}`,
                  animation: `vibe-twinkle ${2 + p.size * 3}s ${-p.delay}s ease-in-out infinite`,
                }}
              />
            );
          case "rain":
            return (
              <span
                key={i}
                className="vibe-particle"
                style={{
                  ...base,
                  width: 2,
                  height: 18 + p.size * 14,
                  borderRadius: 2,
                  background:
                    `linear-gradient(to bottom, transparent, color-mix(in oklab, ${tint} 50%, transparent))`,
                  animationName: "vibe-rain",
                  animationTimingFunction: "linear",
                  animationIterationCount: "infinite",
                }}
              />
            );
        }
      })}
    </div>
  );
}
