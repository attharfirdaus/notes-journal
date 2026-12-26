"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "@/components/link";
import { Morph } from "@/components/page-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
  Bold,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Lightbulb,
  Italic,
  List,
  Pencil,
  Shuffle,
  StickyNote,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { deleteJournal, saveJournal } from "@/actions/journal";
import { Button, IconButton, Modal } from "@/components/ui";
import { RichText } from "@/components/rich-text";
import { usePrefs } from "@/components/prefs";
import { useToast } from "@/components/toast";
import {
  cardDef, cardToText, hasAnswers, isCardKey, newCardData, withPet, type CardData, type CardKey,
} from "@/lib/cards";
import { celebrate, sfx } from "@/lib/fx";
import { FEELINGS, MOODS, randomPrompt } from "@/lib/journal";
import { addDays, formatDate } from "@/lib/time";
import type { JournalEntry } from "@/lib/types";
import { CardForm, CardPage, CardPicker } from "./journal-card";

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";
const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];

export function JournalEditor({
  date,
  today,
  entry,
  pastQuestion,
}: {
  date: string;
  today: string;
  entry: JournalEntry | null;
  /** Left by the most recent chain letter before this day. */
  pastQuestion: string | null;
}) {
  const router = useRouter();
  const prefs = usePrefs();
  const { toast } = useToast();
  // A page is either a card (card + data) or free writing (content). Until one of
  // them is started, the page offers cards.
  const savedCard = isCardKey(entry?.card) && entry.card_data ? entry.card : null;
  const [card, setCard] = useState<CardKey | null>(savedCard);
  const [data, setData] = useState<CardData | null>(savedCard ? entry!.card_data : null);
  const [editingCard, setEditingCard] = useState(!entry?.card_data?.done);
  const [content, setContent] = useState(savedCard ? "" : (entry?.content ?? ""));
  const [writing, setWriting] = useState(!savedCard && Boolean(entry?.content.trim()));
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [feelings, setFeelings] = useState<string[]>(entry?.feelings ?? []);
  const [prompt, setPrompt] = useState<string | null>(entry?.prompt ?? null);
  const [exists, setExists] = useState(Boolean(entry));
  const [preview, setPreview] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const firstRender = useRef(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const awarded = useRef(Boolean(entry?.card_data?.done));
  const saveNow = useRef(false);
  const text = card && data ? cardToText(card, data) : content;

  useEffect(() => {
    // Offer a prompt on pages without one yet; random choice must happen on the client.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!entry || (!entry.content && !entry.prompt)) setPrompt((p) => p ?? randomPrompt());
  }, [entry]);

  const persist = useCallback(async () => {
    if (!exists && !text.trim() && mood === null) {
      setSave("idle");
      return;
    }
    setSave("saving");
    const res = await saveJournal({
      entry_date: date,
      content: text,
      mood,
      feelings: feelings as (typeof FEELINGS)[number][],
      prompt: writing ? prompt : null,
      card,
      card_data: data,
    });
    if (!res.ok) {
      setSave("error");
      toast({ icon: TriangleAlert, title: "Couldn't save", body: res.error });
      return;
    }
    setSave("saved");
    if (card && data?.done && !awarded.current) {
      awarded.current = true;
      celebrate("small");
      if (prefs.soundEffects) sfx.tada();
      toast({
        icon: StickyNote,
        title: `${withPet(cardDef(card).name, prefs.petName)} sticker, stuck!`,
        body: "Tap to open your album.",
        href: "/journal/stickers",
      });
    }
    if (res.data.created) {
      setExists(true);
      const s = res.data.streak;
      if (date === today && s.current > 0) {
        const milestone = STREAK_MILESTONES.includes(s.current);
        celebrate(milestone ? "big" : "small");
        if (prefs.soundEffects) sfx.chime();
        toast({
          icon: Flame,
          title: milestone
            ? `${s.current}-day streak! Incredible!`
            : `Streak: ${s.current} day${s.current === 1 ? "" : "s"}`,
          body: `${prefs.petName} is so proud of you.`,
        });
      }
    }
  }, [exists, text, mood, feelings, prompt, writing, card, data, date, today, toast, prefs.soundEffects, prefs.petName]);

  // Autosave shortly after the user stops typing.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setSave("dirty");
    const t = setTimeout(() => void persist(), saveNow.current ? 0 : 900);
    saveNow.current = false;
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, mood, feelings, card, data]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (save !== "dirty" && save !== "saving") return;
    const onBefore = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBefore);
    return () => window.removeEventListener("beforeunload", onBefore);
  }, [save]);

  /** The pressed button is about to disappear, so hand focus to what replaces it. */
  const focusStage = () => requestAnimationFrame(() => stageRef.current?.focus());
  const pickCard = (key: CardKey) => {
    setData(newCardData(key, date, pastQuestion));
    setCard(key);
    setEditingCard(true);
    if (prefs.soundEffects) sfx.pop();
    focusStage();
  };
  const finishCard = () => {
    saveNow.current = true;
    setData((d) => d && { ...d, done: true });
    setEditingCard(false);
    focusStage();
  };
  const putCardAway = (keepWords: boolean) => {
    setContent(keepWords ? text : "");
    setWriting(keepWords);
    setCard(null);
    setData(null);
    awarded.current = false;
    setConfirmSwitch(false);
    focusStage();
  };

  const wrap = (before: string, after = before) => {
    const el = textRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = content.slice(s, e) || "text";
    const next = content.slice(0, s) + before + selected + after + content.slice(e);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  };
  const bullet = () => {
    const el = textRef.current;
    if (!el) return;
    const s = el.selectionStart;
    const lineStart = content.lastIndexOf("\n", s - 1) + 1;
    setContent(content.slice(0, lineStart) + "- " + content.slice(lineStart));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + 2, s + 2);
    });
  };

  const isToday = date === today;
  const title = isToday
    ? "Today"
    : formatDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const status = { idle: "", dirty: "Editing…", saving: "Saving…", saved: "Saved", error: "Not saved" }[save];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link
          href="/journal"
          className="inline-flex items-center gap-1 rounded-paper px-2 py-1.5 text-sm font-bold text-ink-soft hover:bg-soft hover:text-ink pointer-coarse:min-h-11"
        >
          <ChevronLeft size={18} /> Journal
        </Link>
        <div className="flex items-center gap-1">
          <IconButton label="Previous day" onClick={async () => router.push(`/journal/${addDays(date, -1)}`, { transitionTypes: ["nav-back"] })}>
            <ChevronLeft size={20} />
          </IconButton>
          <IconButton label="Next day" disabled={isToday} onClick={async () => router.push(`/journal/${addDays(date, 1)}`, { transitionTypes: ["nav-forward"] })}>
            <ChevronRight size={20} />
          </IconButton>
          {exists ? (
            <IconButton label="Delete entry" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={19} />
            </IconButton>
          ) : null}
        </div>
      </div>

      <header className="mb-4">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-3xl font-bold">{title}</h1>
          <span className="shrink-0 text-xs font-bold text-ink-soft" aria-live="polite">
            {status}
          </span>
        </div>
        {!isToday && !exists ? (
          <p className="mt-1 text-sm text-ink-soft">
            Backfilling a past day is welcome. It just won&apos;t count toward your streak.
          </p>
        ) : null}
      </header>

      <Morph name={`day-${date}`}>
      <section className="rounded-paper border border-line bg-card p-5">
        <p className="mb-3 font-bold">How are you feeling?</p>
        <div className="flex justify-between gap-1 sm:justify-start sm:gap-3" role="radiogroup" aria-label="Mood">
          {MOODS.map((m) => {
            const on = mood === m.value;
            return (
              <motion.button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={m.label}
                onClick={() => {
                  setMood(on ? null : m.value);
                  if (!on && prefs.soundEffects) sfx.pop();
                }}
                whileHover={{ scale: 1.15, rotate: -4 }}
                whileTap={{ scale: 0.9 }}
                animate={on ? { scale: [1, 1.35, 1.15] } : { scale: 1 }}
                className={clsx(
                  "flex flex-col items-center gap-1 rounded-paper border-2 p-2 transition sm:w-20",
                  on ? "border-transparent" : "border-transparent opacity-70 hover:opacity-100",
                )}
                style={on ? { background: `${m.color}55` } : undefined}
              >
                <m.Icon size={30} strokeWidth={2.25} aria-hidden className={clsx("sm:h-9 sm:w-9", on && "bob")} />
                <span className="text-[11px] font-bold">{m.label}</span>
              </motion.button>
            );
          })}
        </div>
      </section>
      </Morph>

      <div ref={stageRef} tabIndex={-1} className="mt-6 scroll-mt-24 outline-none">
        {card && data ? (
          editingCard ? (
            <CardForm
              key={card}
              card={card}
              data={data}
              petName={prefs.petName}
              onChange={setData}
              onDone={finishCard}
              onSwitch={() => (hasAnswers(card, data) ? setConfirmSwitch(true) : putCardAway(false))}
            />
          ) : (
            <CardPage
              card={card}
              data={data}
              petName={prefs.petName}
              onEdit={() => {
                setEditingCard(true);
                focusStage();
              }}
            />
          )
        ) : writing ? (
          <>
          <AnimatePresence>
            {prompt ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 flex items-center gap-3 rounded-paper border-2 border-dashed border-tone-text/40 bg-tone-soft p-3"
              >
                <Lightbulb size={22} className="shrink-0 text-tone-text" aria-hidden />
                <p className="flex-1 font-semibold italic">{prompt}</p>
                <IconButton label="Another prompt" onClick={() => setPrompt(randomPrompt(prompt))}>
                  <Shuffle size={18} />
                </IconButton>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <section className="mt-4 rounded-paper border border-line bg-card">
            <div className="flex items-center gap-1 border-b-2 border-line px-3 py-2">
              <IconButton label="Bold" onClick={() => wrap("**")} disabled={preview} className="h-9 w-9">
                <Bold size={17} />
              </IconButton>
              <IconButton label="Italic" onClick={() => wrap("_")} disabled={preview} className="h-9 w-9">
                <Italic size={17} />
              </IconButton>
              <IconButton label="Bullet list" onClick={bullet} disabled={preview} className="h-9 w-9">
                <List size={17} />
              </IconButton>
              <div className="flex-1" />
              <Button size="sm" variant="soft" onClick={() => setPreview((v) => !v)}>
                {preview ? <Pencil size={15} /> : <Eye size={15} />} {preview ? "Edit" : "Preview"}
              </Button>
            </div>
            {preview ? (
              <div className="min-h-64 px-5 py-4">
                {content.trim() ? <RichText text={content} /> : <p className="text-ink-soft">Nothing written yet.</p>}
              </div>
            ) : (
              <textarea
                ref={textRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={20000}
                placeholder={prompt ? "Start with the prompt above, or write anything…" : "Dear diary…"}
                aria-label="Journal entry"
                className="min-h-64 w-full resize-y rounded-b-[2rem] bg-transparent px-5 py-4 text-[16px] leading-relaxed outline-none placeholder:text-ink-soft"
              />
            )}
          </section>
          <div className="mt-2 flex items-center justify-between px-2 text-xs text-ink-soft">
            <span>
              {words} word{words === 1 ? "" : "s"}
            </span>
            <span>Supports **bold**, _italic_ and - lists</span>
          </div>
            {content.trim() ? null : (
              <Button size="sm" variant="soft" className="mt-3" onClick={() => putCardAway(false)}>
                <StickyNote size={15} aria-hidden /> Pick a card instead
              </Button>
            )}
          </>
        ) : mood !== null ? (
          <CardPicker
            mood={mood}
            date={date}
            petName={prefs.petName}
            onPick={pickCard}
            onWrite={() => {
              setWriting(true);
              requestAnimationFrame(() => textRef.current?.focus());
            }}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-paper border border-dashed border-edge bg-card p-4">
            <p className="hand text-ink">Pick a mood and I&apos;ll deal you three cards.</p>
            <Button
              size="sm"
              variant="soft"
              onClick={() => {
                setWriting(true);
                requestAnimationFrame(() => textRef.current?.focus());
              }}
            >
              <Pencil size={15} aria-hidden /> Just write
            </Button>
          </div>
        )}
      </div>

      {mood !== null || writing || card ? (
        <section className="mt-6">
        <p className="mb-2 font-bold">Any of these?</p>
        <div className="stagger flex flex-wrap gap-1.5">
          {FEELINGS.map((f) => {
            const on = feelings.includes(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => setFeelings((xs) => (on ? xs.filter((x) => x !== f) : [...xs, f].slice(0, 10)))}
                className={clsx(
                  "rounded-full border pointer-coarse:min-h-11 px-3 py-1 text-sm font-bold transition hover:border-edge",
                  on ? "border-tone-text bg-tone-soft" : "border-line bg-card text-ink-soft",
                )}
              >
                {f}
              </button>
            );
          })}
        </div>
        </section>
      ) : null}

      <Modal open={confirmSwitch} onClose={() => setConfirmSwitch(false)} title="Put this card away?">
        <p className="text-ink-soft">You already wrote on it. Keep the words as a normal page, or clear them and pick again.</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={() => putCardAway(true)}>Keep my words</Button>
          <Button variant="soft" onClick={() => putCardAway(false)}>Clear and pick again</Button>
        </div>
      </Modal>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this entry?">
        <p className="text-ink-soft">
          This can&apos;t be undone{isToday ? ", and today will no longer count toward your streak" : ""}.
        </p>
        <div className="mt-5 flex gap-2">
          <Button variant="soft" className="flex-1" onClick={() => setConfirmDelete(false)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={async () => {
              const res = await deleteJournal(date);
              if (!res.ok) return toast({ icon: TriangleAlert, title: "Couldn't delete", body: res.error });
              toast({ icon: Trash2, title: "Entry deleted" });
              router.push("/journal", { transitionTypes: ["nav-back"] });
            }
            }
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
