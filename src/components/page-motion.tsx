"use client";

import { usePathname } from "next/navigation";
import { useState, ViewTransition, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { toneFor } from "@/lib/tones";
import { Button } from "./ui";

const DIRECTION = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "page" };

/** Turns the page on every route change. Search params (filters, months) don't count as a new page. */
export function PageTransition({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <ViewTransition key={path} enter={DIRECTION} exit={DIRECTION} default="none">
      <div data-tone={toneFor(path)}>{children}</div>
    </ViewTransition>
  );
}

/** The same thing on two pages: a card grows into the page it opens. `name` must be unique per page. */
export function Morph({ name, children }: { name: string; children: ReactNode }) {
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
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
