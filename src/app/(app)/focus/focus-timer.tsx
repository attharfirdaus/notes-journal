"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import {
  AlarmClock,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Timer,
  TriangleAlert,
  Volume2,
  VolumeX,
} from "lucide-react";
import { saveFocusSession } from "@/actions/focus";
import { Mascot } from "@/components/mascot";
import { FindArt } from "@/components/sticker-art";
import { Button, IconButton, Segmented, Spinner } from "@/components/ui";
import { useToast } from "@/components/toast";
import { AmbientEngine, LAYER_GROUPS, LAYERS, type LayerId } from "@/lib/ambient";
import { findByKey, MIN_TRIP_MINUTES, placeFor, PLACES, type Find } from "@/lib/finds";
import { celebrate } from "@/lib/fx";
import type { PetMood, PetStage } from "@/lib/pet";

// three.js is large, so it is fetched when a trip starts and not with the page.
const TripScene = lazy(() => import("./trip-scene"));

let webgl: boolean | undefined;
function hasWebgl() {
  if (webgl === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl = gl !== null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
}

/** If the 3D scene can't load or draw, the flat trail takes over and the timer keeps going. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Mode = "focus" | "short" | "long";
type Durations = Record<Mode, number>;
const DEFAULTS: Durations = { focus: 25, short: 5, long: 15 };
const MAX_MINUTES: Durations = { focus: 180, short: 60, long: 60 };
const SETTINGS_KEY = "tb-focus-settings";
const MODE_META: Record<Mode, { label: string; color: string; line: string }> = {
  focus: { label: "Focus", color: "var(--primary)", line: "Deep breath. One thing at a time." },
  short: { label: "Short break", color: "var(--second)", line: "Stretch, sip some water, look outside." },
  long: { label: "Long break", color: "var(--accent)", line: "You earned a proper rest!" },
};

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Out to the trees by half time, home again at the end. */
function Trail({ progress, children }: { progress: number; children: ReactNode }) {
  const p = Math.max(0, Math.min(1, progress));
  const out = p < 0.5 ? p * 2 : 2 - p * 2;
  return (
    <div className="relative mb-2 h-20">
      <div aria-hidden className="absolute inset-x-2 bottom-2 border-b-2 border-dashed border-edge" />
      <svg viewBox="0 0 60 60" className="absolute bottom-2 right-0 h-16 w-16" aria-hidden>
        <path d="M18 60 V46 M42 60 V44" stroke="#8B5E34" strokeWidth={5} />
        <path d="M18 14 L32 48 H4Z" fill="#5F9E63" />
        <path d="M42 4 L58 46 H26Z" fill="#74B276" />
      </svg>
      <div className="absolute bottom-1" style={{ left: `calc((100% - 7rem) * ${out})` }}>
        <div className={p < 0.5 ? undefined : "-scale-x-100"}>{children}</div>
      </div>
    </div>
  );
}

export function FocusTimer({
  focusToday,
  petName,
  stage,
  mood,
}: {
  focusToday: number;
  petName: string;
  stage: PetStage;
  mood: PetMood;
}) {
  const { toast } = useToast();
  const [durations, setDurations] = useState<Durations>(DEFAULTS);
  const [mode, setMode] = useState<Mode>("focus");
  const [remaining, setRemaining] = useState(DEFAULTS.focus * 60000);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [minutesToday, setMinutesToday] = useState(focusToday);
  const [justFinished, setJustFinished] = useState(false);
  const [found, setFound] = useState<Find | null>(null);
  const [volumes, setVolumes] = useState<Partial<Record<LayerId, number>>>({});
  const [draft, setDraft] = useState<string | null>(null);
  const [loading, setLoading] = useState<LayerId[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const engine = useRef<AmbientEngine | null>(null);

  // Restore saved durations after mount (localStorage is client-only).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null") as Durations | null;
      if (saved?.focus) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDurations(saved);
        setRemaining(saved.focus * 60000);
      }
    } catch {}
    return () => {
      engine.current?.close();
      engine.current = null;
    };
  }, []);

  const running = endsAt !== null;
  const total = durations[mode] * 60000;

  const ensureEngine = () => {
    engine.current ??= new AmbientEngine();
    void engine.current.resume();
    return engine.current;
  };

  const switchMode = useCallback(
    (m: Mode) => {
      setMode(m);
      setEndsAt(null);
      setStartedAt(null);
      setRemaining(durations[m] * 60000);
    },
    [durations],
  );

  const finish = useCallback(async () => {
    setEndsAt(null);
    setRemaining(0);
    ensureEngine().chime();
    if (mode === "focus") {
      const minutes = durations.focus;
      setMinutesToday((m) => m + minutes);
      setRound((r) => r + 1);
      setJustFinished(true);
      celebrate("big");
      toast({ icon: Timer, title: `${minutes} focused minutes!`, body: `${petName} is impressed. Time for a break.`, duration: 15000 });
      if (document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted") {
        new Notification(" Focus session complete!", { body: "Take a break. You earned it.", icon: "/icons/192", requireInteraction: true });
      }
      const res = await saveFocusSession({
        started_at: startedAt ?? new Date(Date.now() - minutes * 60000).toISOString(),
        duration_min: minutes,
        item_id: null,
      });
      if (!res.ok) toast({ icon: TriangleAlert, title: "Session not saved", body: res.error });
      else setFound(findByKey(res.data.found));
      const nextMode: Mode = (round + 1) % 4 === 0 ? "long" : "short";
      setMode(nextMode);
      setRemaining(durations[nextMode] * 60000);
    } else {
      toast({ icon: AlarmClock, title: "Break's over!", body: "Ready for another round?", duration: 15000 });
      if (document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted") {
        new Notification("⏰ Break's over!", { body: "Ready for another round?", icon: "/icons/192", requireInteraction: true });
      }
      // Break selesai langsung lanjut ke sesi focus berikutnya.
      setMode("focus");
      setFound(null);
      setJustFinished(false);
      setRemaining(durations.focus * 60000);
      setEndsAt(Date.now() + durations.focus * 60000);
      setStartedAt(new Date().toISOString());
      return;
    }
    setStartedAt(null);
  }, [mode, durations, startedAt, round, petName, toast]);

  // Timestamp-based ticking stays accurate in background tabs.
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const left = endsAt - Date.now();
      if (left <= 0) void finish();
      else setRemaining(left);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt, finish]);

  useEffect(() => {
    document.title = running ? `${fmt(remaining)} · ${MODE_META[mode].label}` : "Focus · Keepsake";
  }, [running, remaining, mode]);

  const toggle = () => {
    ensureEngine();
    setJustFinished(false);
    if (mode === "focus") setFound(null);
    if (running) {
      setRemaining(endsAt - Date.now());
      setEndsAt(null);
    } else {
      if (remaining <= 0) setRemaining(total);
      setEndsAt(Date.now() + (remaining > 0 ? remaining : total));
      setStartedAt((s) => s ?? new Date().toISOString());
      if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    }
  };

  const play = (vs: typeof volumes, on: boolean) => {
    const e = ensureEngine();
    setVolumes(vs);
    setSoundOn(on);
    LAYERS.forEach(({ id, label }) => {
      const loaded = e.setVolume(id, on ? (vs[id] ?? 0) : 0);
      if (!loaded) return;
      setLoading((ids) => [...ids, id]);
      loaded
        .catch(() => {
          if (engine.current !== e) return; // the page was left meanwhile
          setVolumes((now) => ({ ...now, [id]: 0 }));
          toast({ icon: TriangleAlert, title: `Couldn't load ${label}`, body: "Check your connection and pick it again." });
        })
        .finally(() => setLoading((ids) => ids.filter((x) => x !== id)));
    });
  };
  const chosen = LAYERS.filter((l) => volumes[l.id]);

  // Nothing chosen yet? Start with gentle rain.
  const toggleSound = () => play(chosen.length ? volumes : { rain: 0.5 }, !soundOn);

  const toggleLayer = (id: LayerId) => {
    const vs = { ...volumes, [id]: volumes[id] ? 0 : 0.5 };
    // Adding a sound switches ambience on. Taking one away never does.
    play(vs, vs[id] ? true : soundOn && Object.values(vs).some(Boolean));
  };

  // The length can change until the clock has started. After that, Reset comes first.
  const atRest = !running && remaining === total;
  const step = mode === "short" ? 1 : 5;
  const setMinutes = (minutes: number) => {
    const d = { ...durations, [mode]: Math.max(1, Math.min(MAX_MINUTES[mode], minutes)) };
    setDurations(d);
    setRemaining(d[mode] * 60000);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(d));
    } catch {}
  };

  const progress = 1 - remaining / total;
  const place = placeFor(durations.focus);
  const onTrip = mode === "focus" && place !== null && (running || (startedAt !== null && remaining > 0));
  const reduced = useReducedMotionConfig();
  const home = !onTrip && place !== null && (justFinished || found !== null);
  const in3d = (onTrip || home) && !reduced && hasWebgl();
  const flatTrip = onTrip ? (
    <Trail progress={progress}>
      <Mascot stage={stage} mood={running ? "happy" : "neutral"} size={64} label={petName} />
    </Trail>
  ) : null;
  const R = 108;
  const C = 2 * Math.PI * R;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className="flex flex-col items-center self-start rounded-paper border border-line bg-card p-5 lg:sticky lg:top-8">
        <div className="w-full max-w-sm">
          <Segmented<Mode>
            label="Timer mode"
            value={mode}
            onChange={switchMode}
            options={(Object.keys(MODE_META) as Mode[]).map((m) => ({ value: m, label: MODE_META[m].label }))}
          />
        </div>

        <div className={clsx("relative my-6 h-64 w-64", running && "breathe")}>
          <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx={120} cy={120} r={R} fill="none" stroke="var(--soft)" strokeWidth={16} />
            <motion.circle
              cx={120}
              cy={120}
              r={R}
              fill="none"
              stroke={MODE_META[mode].color}
              strokeWidth={16}
              strokeLinecap="round"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: C * (1 - Math.max(0, Math.min(1, progress))) }}
              transition={{ duration: 0.3, ease: "linear" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-6xl font-bold tabular-nums" role="timer" aria-live="off">
              {fmt(remaining)}
            </span>
            {/* Same height either way, so the clock never jumps. */}
            <div className="flex h-11 items-center">
              {atRest ? (
                <>
                  <IconButton label="Less time" disabled={durations[mode] <= 1} onClick={() => setMinutes(Math.ceil(durations[mode] / step) * step - step)}>
                    <Minus size={18} />
                  </IconButton>
                  <label className="flex items-center gap-1 text-sm font-bold text-ink-soft">
                    <input
                      inputMode="numeric"
                      aria-label={`${MODE_META[mode].label} minutes`}
                      value={draft ?? durations[mode]}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
                        setDraft(digits);
                        if (Number(digits)) setMinutes(Number(digits));
                      }}
                      onFocus={(e) => e.target.select()}
                      onBlur={() => setDraft(null)}
                      className="h-8 w-10 rounded-paper border border-edge bg-card text-center text-base font-bold text-ink outline-none focus:border-primary-text"
                    />
                    min
                  </label>
                  <IconButton label="More time" disabled={durations[mode] >= MAX_MINUTES[mode]} onClick={() => setMinutes(Math.floor(durations[mode] / step) * step + step)}>
                    <Plus size={18} />
                  </IconButton>
                </>
              ) : (
                <span className="text-sm font-bold text-ink-soft">{MODE_META[mode].label}</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <IconButton
            label="Reset"
            onClick={() => {
              setEndsAt(null);
              setStartedAt(null);
              setRemaining(total);
            }}
          >
            <RotateCcw size={20} />
          </IconButton>
          <Button size="lg" onClick={toggle} className="w-40">
            {running ? <Pause size={20} /> : <Play size={20} />}{" "}
            {running ? "Pause" : remaining < total && remaining > 0 ? "Resume" : "Start"}
          </Button>
          <IconButton
            label={mode === "focus" ? "Skip to break (not counted)" : "Skip break"}
            onClick={() => switchMode(mode === "focus" ? ((round + 1) % 4 === 0 ? "long" : "short") : "focus")}
          >
            <SkipForward size={20} />
          </IconButton>
        </div>

        <p className="mt-4 text-center text-sm text-ink-soft">{MODE_META[mode].line}</p>
      </section>

      <div className="stagger space-y-5">
        <section className="rounded-paper border border-line bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold"> Ambience</h2>
            <Button size="sm" variant={soundOn ? "primary" : "soft"} onClick={toggleSound}>
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />} {soundOn ? "On" : "Off"}
            </Button>
          </div>
          <div className="space-y-4">
            {LAYER_GROUPS.map((g) => (
              <div key={g.title} role="group" aria-label={g.title}>
                <p className="mb-1.5 text-sm font-bold text-ink-soft">{g.title}</p>
                <div className="flex flex-wrap gap-2">
                  {g.layers.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={Boolean(volumes[l.id])}
                      aria-busy={loading.includes(l.id) || undefined}
                      onClick={() => toggleLayer(l.id)}
                      className={clsx(
                        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition active:scale-95",
                        volumes[l.id] ? "border-tone-text bg-tone-soft text-ink" : "border-edge text-ink-soft hover:bg-soft hover:text-ink",
                      )}
                    >
                      {loading.includes(l.id) ? <Spinner className="h-4 w-4" /> : <l.Icon size={16} aria-hidden />} {l.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {chosen.length ? (
            <div className={clsx("mt-4 space-y-1 border-t border-line pt-3", !soundOn && "opacity-60")}>
              {chosen.map((l) => (
                <label key={l.id} className="flex min-h-9 items-center gap-3 text-sm font-bold">
                  <span className="w-28 shrink-0">{l.label}</span>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={volumes[l.id]}
                    onChange={(e) => play({ ...volumes, [l.id]: Number(e.target.value) }, true)}
                    className="min-w-0 flex-1 accent-[var(--second)] pointer-coarse:h-11"
                    aria-label={`${l.label} volume`}
                  />
                </label>
              ))}
            </div>
          ) : null}
          <p className="mt-3 text-xs text-ink-soft">
            Pick one, or mix a few. Recordings are from{" "}
            <a href="https://github.com/rafaelmardojai/blanket" className="underline" target="_blank" rel="noreferrer">Blanket</a>.
            Trimmed and softened from{" "}
            <a href="https://freesound.org/people/alex36917/sounds/524605/" className="underline" target="_blank" rel="noreferrer">rain by alex36917</a>{" "}
            and{" "}
            <a href="https://freesound.org/people/Luftrum/sounds/48412/" className="underline" target="_blank" rel="noreferrer">waves by Luftrum</a>,{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/" className="underline" target="_blank" rel="noreferrer">CC BY 4.0</a>.
          </p>
        </section>

        <section data-tone="accent" className="rounded-paper border border-line bg-tone-soft p-5">
          <h2 className="mb-3 font-display text-lg font-bold">{petName}&apos;s expedition</h2>
          {in3d && place ? (
            <SceneBoundary fallback={flatTrip}>
              <div className="relative mb-3 h-56 overflow-hidden rounded-paper sm:h-64">
                <Suspense fallback={<div className="flex h-full flex-col justify-end">{flatTrip}</div>}>
                  <TripScene
                    endsAt={endsAt}
                    remaining={remaining}
                    total={durations.focus * 60000}
                    place={place}
                    stage={stage}
                    home={home}
                    find={found?.key ?? null}
                  />
                </Suspense>
              </div>
            </SceneBoundary>
          ) : (
            flatTrip
          )}
          <div className="flex items-center gap-3">
            {onTrip || (in3d && !found) ? null : found ? (
              <FindArt item={found.key} size={70} className="shrink-0" />
            ) : (
              <Mascot stage={stage} mood={running ? "happy" : justFinished ? "ecstatic" : mood} size={70} label={petName} />
            )}
            <div className="min-w-0 text-sm">
              <p className="font-bold" aria-live="polite">
                {onTrip
                  ? progress < 0.5
                    ? `${petName} is off to the ${PLACES[place].name.toLowerCase()}`
                    : `${petName} is on the way back`
                  : found
                    ? `${petName} is back with something: ${found.name.toLowerCase()}!`
                    : mode === "focus"
                      ? place
                        ? `${petName} is packed for the ${PLACES[place].name.toLowerCase()}.`
                        : `${petName} needs ${MIN_TRIP_MINUTES} minutes or more for a trip.`
                      : `${petName} is taking a break with you.`}
              </p>
              <p className="text-ink-soft">
                Today: {minutesToday} min · {round} session{round === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
