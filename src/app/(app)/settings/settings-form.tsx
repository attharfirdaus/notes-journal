"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import clsx from "clsx";
import {
  AlarmClock,
  Check,
  Hand,
  Laptop,
  LogOut,
  Moon,
  Palette,
  Send,
  ShieldCheck,
  Squirrel,
  Sun,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { deleteAccount, signOut, updatePassword } from "@/actions/auth";
import { sendTestPush } from "@/actions/notifications";
import { updateProfile, type ProfilePatch } from "@/actions/settings";
import { Button, Chip, Input, Modal, Segmented, Switch } from "@/components/ui";
import { isIos, isStandalone, usePush } from "@/components/push";
import { useToast } from "@/components/toast";
import { REMINDER_PRESETS } from "@/lib/note-meta";
import { swatches, THEMES, VIBES } from "@/lib/themes";
import type { Tone } from "@/lib/tones";
import type { ColorMode, Profile } from "@/lib/types";
import { THEME_ICONS, VIBE_ICONS } from "@/lib/icons";

function Section({ title, icon: Icon, tone, children }: { title: string; icon: LucideIcon; tone?: Tone; children: ReactNode }) {
  return (
    <section className="rounded-paper border border-line bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold">
        <span data-tone={tone} className="inline-flex rounded-paper bg-tone-soft p-1.5 text-tone-text">
          <Icon size={18} strokeWidth={2.5} aria-hidden />
        </span>
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function SettingsForm({ profile, email }: { profile: Profile; email: string }) {
  const { toast } = useToast();
  const [p, setP] = useState(profile);
  const [zones, setZones] = useState<string[]>([profile.timezone]);
  const [, start] = useTransition();
  const push = usePush();

  useEffect(() => {
    try {
      const all = Intl.supportedValuesOf("timeZone");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setZones(all.includes(profile.timezone) ? all : [profile.timezone, ...all]);
    } catch {}
  }, [profile.timezone]);

  const save = (patch: ProfilePatch, quiet = false) => {
    setP((x) => ({ ...x, ...patch }) as Profile);
    // Preview appearance instantly.
    const root = document.documentElement;
    if (patch.theme) root.dataset.theme = patch.theme;
    if (patch.color_mode) root.dataset.mode = patch.color_mode;
    if (patch.reduce_motion !== undefined) root.dataset.reduceMotion = String(patch.reduce_motion);
    start(async () => {
      const res = await updateProfile(patch);
      if (!res.ok) toast({ icon: TriangleAlert, title: "Couldn't save", body: res.error });
      else if (!quiet) toast({ icon: Check, title: "Saved" });
    });
  };

  const [pwState, pwAction, pwPending] = useActionState(updatePassword, undefined);
  const [delState, delAction, delPending] = useActionState(deleteAccount, undefined);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(p.display_name);
  const [pet, setPet] = useState(p.pet_name);

  return (
    <div className="stagger space-y-5">
      <Section title="You & your sidekick" icon={Squirrel}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Your nickname"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== p.display_name && save({ display_name: name })}
          />
          <Input
            label="Sidekick name"
            value={pet}
            maxLength={20}
            onChange={(e) => setPet(e.target.value)}
            onBlur={() => (pet.trim() ? pet !== p.pet_name && save({ pet_name: pet.trim() }) : setPet(p.pet_name))}
          />
        </div>
        <Input
          label="Birthday"
          type="date"
          min="1900-01-01"
          defaultValue={p.birthday ?? ""}
          onBlur={(e) => {
            const v = e.target.value || null;
            if (v !== p.birthday) save({ birthday: v });
          }}
        />
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-ink-soft">Time zone</span>
          <select
            value={p.timezone}
            onChange={(e) => save({ timezone: e.target.value })}
            className="h-12 w-full rounded-paper border border-edge bg-card px-3 font-semibold outline-none focus:border-primary-text"
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-ink-soft">Used for streaks, reminders and “today”.</span>
        </label>
      </Section>

      <Section title="Look & feel" icon={Palette} tone="second">
        <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => save({ theme: t.id }, true)}
              aria-pressed={p.theme === t.id}
              className={clsx(
                "rounded-paper border-2 p-3 text-left transition hover:border-edge",
                p.theme === t.id ? "border-primary-text ring-2 ring-primary" : "border-line",
              )}
              style={{ background: t.light.bg }}
            >
              <div className="flex gap-1">
                {swatches(t).map((c) => (
                  <span key={c} className="h-5 w-5 rounded-full border border-black/10" style={{ background: c }} />
                ))}
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-sm font-bold" style={{ color: t.light.ink }}>
                {(() => {
                  const I = THEME_ICONS[t.id];
                  return <I size={15} aria-hidden />;
                })()}{" "}
                {t.name}
              </div>
            </button>
          ))}
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-bold text-ink-soft">Mode</span>
          <Segmented<ColorMode>
            label="Color mode"
            value={p.color_mode}
            onChange={(v) => save({ color_mode: v }, true)}
            options={[
              {
                value: "light",
                label: (
                  <>
                    <Sun size={15} /> Light
                  </>
                ),
              },
              {
                value: "dark",
                label: (
                  <>
                    <Moon size={15} /> Dark
                  </>
                ),
              },
              {
                value: "system",
                label: (
                  <>
                    <Laptop size={15} /> Auto
                  </>
                ),
              },
            ]}
          />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-bold text-ink-soft">Background vibe</span>
          <div className="flex flex-wrap gap-2">
            {VIBES.map((v) => (
              <Chip key={v.id} active={p.vibe === v.id} onClick={() => save({ vibe: v.id }, true)}>
                {(() => {
                  const I = VIBE_ICONS[v.id];
                  return <I size={14} className="mr-1 inline-block align-[-2px]" aria-hidden />;
                })()}
                {v.name}
              </Chip>
            ))}
          </div>
        </div>
        <Switch
          label="Reduce motion"
          description="Turns off background animations and most movement."
          checked={p.reduce_motion}
          onChange={(v) => save({ reduce_motion: v }, true)}
        />
        <Switch
          label="Sound effects"
          description="Little pops and chimes when you check things off."
          checked={p.sound_effects}
          onChange={(v) => save({ sound_effects: v }, true)}
        />
      </Section>

      <Section title="Reminders" icon={AlarmClock} tone="accent">
        <div>
          <span className="mb-1.5 block text-sm font-bold text-ink-soft">For tasks with a deadline, remind me…</span>
          <div className="flex flex-wrap gap-1.5">
            {REMINDER_PRESETS.map((r) => {
              const on = p.reminder_defaults.includes(r.value);
              return (
                <Chip
                  key={r.value}
                  active={on}
                  onClick={() => {
                    const next = on
                      ? p.reminder_defaults.filter((x) => x !== r.value)
                      : [...p.reminder_defaults, r.value];
                    if (next.length > 5) return toast({ icon: Hand, title: "Up to 5 reminders" });
                    save({ reminder_defaults: next }, true);
                  }}
                >
                  {r.label}
                </Chip>
              );
            })}
          </div>
          <span className="mt-1 block text-xs text-ink-soft">
            Applies to new and updated tasks. You can override per item.
          </span>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold text-ink-soft">For schedule items (events), remind me</span>
          <select
            value={p.schedule_reminder}
            onChange={(e) => save({ schedule_reminder: Number(e.target.value) }, true)}
            className="h-11 rounded-paper border border-edge bg-card px-3 font-semibold outline-none focus:border-primary-text"
          >
            {REMINDER_PRESETS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Switch
            label="Daily journal nudge"
            description="A gentle ping if you haven't written yet."
            checked={Boolean(p.journal_nudge_time)}
            onChange={(v) => save({ journal_nudge_time: v ? "20:00" : null })}
          />
          {p.journal_nudge_time ? (
            <input
              type="time"
              value={p.journal_nudge_time.slice(0, 5)}
              onChange={(e) => e.target.value && save({ journal_nudge_time: e.target.value }, true)}
              className="h-11 rounded-paper border border-edge bg-card px-3 font-bold outline-none focus:border-primary-text"
              aria-label="Nudge time"
            />
          ) : null}
        </div>

        <div className="rounded-paper bg-soft p-4">
          <p className="font-bold"> Push notifications on this device</p>
          <p className="mt-1 text-sm text-ink-soft">
            {push.state === "subscribed"
              ? "On. You'll get reminders even when Keepsake is closed."
              : push.state === "denied"
                ? "Blocked in your browser settings. Allow notifications for this site to turn them on."
                : push.state === "unsupported"
                  ? isIos() && !isStandalone()
                    ? "On iPhone/iPad: tap Share → “Add to Home Screen”, open Keepsake from there, then turn this on."
                    : "This browser doesn't support push notifications. In-app reminders still work."
                  : push.state === "unconfigured"
                    ? "Push isn't configured on the server yet (VAPID keys missing). In-app reminders still work."
                    : "Off. In-app reminders still work while Keepsake is open."}
          </p>
          {push.error ? <p className="mt-1 text-sm font-bold text-danger">{push.error}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {push.state === "subscribed" ? (
              <>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={async () => {
                    const res = await sendTestPush();
                    toast(
                      res.ok
                        ? { icon: Send, title: `Test sent to ${res.data.sent} device(s)` }
                        : { icon: TriangleAlert, title: "Test failed", body: res.error },
                    );
                  }}
                >
                  Send test
                </Button>
                <Button size="sm" variant="ghost" onClick={push.unsubscribe} loading={push.busy}>
                  Turn off
                </Button>
              </>
            ) : push.state === "default" ? (
              <Button size="sm" onClick={push.subscribe} loading={push.busy}>
                Turn on
              </Button>
            ) : null}
          </div>
        </div>
      </Section>

      <Section title="Account" icon={ShieldCheck}>
        <p className="text-sm">
          Signed in as <span className="font-bold">{email}</span>
        </p>
        <form action={pwAction} className="space-y-3">
          <p className="font-bold">Change password</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              name="password"
              type="password"
              placeholder="New password"
              autoComplete="new-password"
              minLength={8}
              required
              aria-label="New password"
            />
            <Input
              name="confirm"
              type="password"
              placeholder="Confirm"
              autoComplete="new-password"
              minLength={8}
              required
              aria-label="Confirm password"
            />
          </div>
          {pwState?.error ? <p className="text-sm font-bold text-danger">{pwState.error}</p> : null}
          {pwState?.message ? <p className="text-sm font-bold">{pwState.message}</p> : null}
          <Button type="submit" size="sm" variant="soft" loading={pwPending}>
            Update password
          </Button>
        </form>
        <div className="flex flex-wrap gap-2 border-t-2 border-line pt-4">
          <form action={signOut}>
            <Button type="submit" variant="soft">
              <LogOut size={16} /> Log out
            </Button>
          </form>
          <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="!text-danger">
            Delete account
          </Button>
        </div>
      </Section>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete your account?">
        <form action={delAction} className="space-y-4">
          <p className="text-ink-soft">
            This permanently deletes your notes, journal, capsules and everything else. {p.pet_name} will miss you.
          </p>
          <Input name="confirm" label='Type "DELETE" to confirm' autoComplete="off" required />
          {delState?.error ? <p className="text-sm font-bold text-danger">{delState.error}</p> : null}
          <Button type="submit" variant="danger" className="w-full" loading={delPending}>
            Delete everything
          </Button>
        </form>
      </Modal>
    </div>
  );
}
