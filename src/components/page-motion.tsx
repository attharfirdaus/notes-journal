"use client";

import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useState, ViewTransition, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { toneFor } from "@/lib/tones";
import { Button } from "./ui";

/** Leaves lie in the order of the menu, and a page's subpages right behind it. */
const LEAVES = ["home", "notes", "journal", "focus", "pixels", "capsules", "categories", "notifications", "settings"];
const place = (path: string) => {
  const parts = path.split(/[?#]/)[0].split("/").filter(Boolean);
  return LEAVES.indexOf(parts[0]) * 10 + parts.length;
};

/** `transitionTypes` for a link: undefined turns the leaf forward. */
export const turnTo = (from: string, to: string) => (place(to) < place(from) ? ["turn-back"] : undefined);

/**
 * Turns the page like a leaf in a binder. Forward, the old page swings away on the spine and the new one
 * already lies beneath it; back, the new page swings in on top. Never two half transparent pages at once.
 * Search params (filters, months) don't count as a new page.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [page, setPage] = useState({ path, key: path, turned: false });
  // "/journal/today" redirects to the real date: still the same leaf, so it keeps its key.
  if (page.path !== path) setPage({ path, key: page.path === "/journal/today" ? page.key : path, turned: true });
  return (
    <ViewTransition
      key={page.key}
      exit={{ "turn-back": "leaf-under", default: "leaf-out" }}
      enter={{ "turn-back": "leaf-in", default: "leaf-under" }}
      default="none"
    >
      <main data-tone={toneFor(path)} className={clsx("min-w-0 flex-1", page.turned && "turned")}>
        <div className="mx-auto w-full max-w-5xl px-4 pb-32 pt-[calc(4.5rem+env(safe-area-inset-top))] sm:px-6 md:pb-12 md:pt-8">
          {children}
        </div>
      </main>
    </ViewTransition>
  );
}

/** Visitors have no Settings page yet, so the landing page carries its own off switch. */
export function PauseMotion() {
  const [paused, setPaused] = useState(false);
  return (
    <Button
      size="sm"
      variant="ghost"
      className="pause-motion"
      onClick={() => {
        document.documentElement.dataset.reduceMotion = String(!paused);
        setPaused(!paused);
      }}
    >
      {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />} {paused ? "Play animations" : "Pause animations"}
    </Button>
  );
}
