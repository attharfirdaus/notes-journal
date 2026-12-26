"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "@/components/link";
import { useState, useTransition } from "react";
import { updateItem } from "@/actions/notes";
import { usePrefs } from "@/components/prefs";
import { useToast } from "@/components/toast";
import { EmptyState } from "@/components/ui";
import { celebrate, originFromEvent, sfx } from "@/lib/fx";
import { formatDue } from "@/lib/time";
import type { HomeItem } from "@/lib/types";
import { AlarmClock, CalendarDays, PartyPopper, Sun, TriangleAlert } from "lucide-react";

const SECTIONS = [
  { key: "overdue", title: "Overdue", Icon: AlarmClock },
  { key: "today", title: "Today", Icon: Sun },
  { key: "upcoming", title: "Next 7 days", Icon: CalendarDays },
] as const;

export function HomeItems({ items: initial }: { items: HomeItem[] }) {
  const prefs = usePrefs();
  const { toast } = useToast();
  const [items, setItems] = useState(initial);
  const [, start] = useTransition();

  const complete = (item: HomeItem, e: React.MouseEvent) => {
    celebrate("small", originFromEvent(e));
    if (prefs.soundEffects) sfx.pop();
    setItems((xs) => xs.filter((x) => x.id !== item.id));
    start(async () => {
      const res = await updateItem(item.id, { is_done: true });
      if (!res.ok) {
        setItems((xs) => [...xs, item]);
        return toast({ icon: TriangleAlert, title: "Couldn't update", body: res.error });
      }
      if (res.data.status === "completed") {
        celebrate("big");
        toast({ icon: PartyPopper, title: `${item.note_title} is complete!` });
      }
      if (!res.data.item.is_done && res.data.item.due_at) {
        // Recurring item rolled forward, so show it again with its new date.
        setItems((xs) => [...xs, { ...item, due_at: res.data.item.due_at!, bucket: "upcoming" }]);
      }
    });
  };

  if (!items.length) {
    return (
      <EmptyState icon="ui-cloud-sun" title="Nothing due this week">
        Enjoy the calm, or add a task with a deadline above.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-5">
      {SECTIONS.map((s) => {
        const list = items.filter((i) => i.bucket === s.key);
        if (!list.length) return null;
        return (
          <section key={s.key}>
            <h2 className="mb-2 flex items-center gap-2 font-display text-xl font-bold">
              <s.Icon data-tone="accent" size={20} className="text-tone-text" aria-hidden /> {s.title}{" "}
              <span className="text-base font-normal text-ink-soft">({list.length})</span>
            </h2>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {list.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
                    className="flex items-center gap-3 rounded-paper border border-line bg-card p-2.5"
                  >
                    <button
                      type="button"
                      onClick={(e) => complete(item, e)}
                      aria-label={`Mark “${item.text}” as done`}
                      className="relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2 pointer-coarse:after:content-[''] h-7 w-7 shrink-0 rounded border-[2.5px] border-ink/30 bg-card transition hover:border-primary-text hover:bg-primary/20"
                    />
                    <Link href={`/notes/${item.note_id}`} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center">
                      <span className="block truncate font-semibold">{item.text}</span>
                      <span className="block truncate text-xs text-ink-soft">
                        <span
                          className={s.key === "overdue" ? "font-bold text-danger" : "font-bold"}
                        >
                          {formatDue(item.due_at, prefs.timezone)}
                        </span>{" "}
                        · {item.note_title}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        );
      })}
    </div>
  );
}
