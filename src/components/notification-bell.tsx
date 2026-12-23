"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { pollNotifications } from "@/actions/notifications";
import { useToast } from "./toast";
import { sfx } from "@/lib/fx";
import { usePrefs } from "./prefs";

const SEEN_KEY = "tb-seen-notifications";

function loadSeen(): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

/** Polls once per app shell; toasts new notifications and returns the unread count. */
export function useNotificationPoller(): number {
  const [unread, setUnread] = useState(0);
  const { toast } = useToast();
  const prefs = usePrefs();
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    seen.current = loadSeen();
    let alive = true;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await pollNotifications();
      if (!alive || !res.ok) return;
      setUnread(res.data.unread);
      const fresh = res.data.recent.filter((n) => !seen.current!.has(n.id));
      fresh.forEach((n) => {
        seen.current!.add(n.id);
        toast({ title: n.title, body: n.body, href: n.link ?? "/notifications" });
      });
      if (fresh.length && prefs.soundEffects) sfx.chime();
      try {
        sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen.current!].slice(-100)));
      } catch {}
    };
    void tick();
    const id = setInterval(tick, 60_000);
    const onVis = () => document.visibilityState === "visible" && void tick();
    const onChange = () => void tick();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("tb:notifications-changed", onChange);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("tb:notifications-changed", onChange);
    };
  }, [toast, prefs.soundEffects]);

  return unread;
}

export function NotificationBell({ unread, variant }: { unread: number; variant: "sidebar" | "topbar" }) {
  return (
    <Link
      href="/notifications"
      aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      className={clsx(
        "relative flex items-center gap-3 font-bold",
        variant === "sidebar"
          ? "rounded-paper px-3 py-2.5 text-ink-soft hover:bg-soft hover:text-ink"
          : "h-11 w-11 justify-center rounded-full hover:bg-soft",
      )}
    >
      <motion.span
        key={unread}
        animate={unread ? { rotate: [0, -18, 16, -10, 6, 0] } : undefined}
        transition={{ duration: 0.7 }}
        className="relative inline-flex"
      >
        <Bell size={20} />
        <AnimatePresence>
          {unread > 0 ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-black text-danger-ink"
            >
              {unread > 99 ? "99+" : unread}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </motion.span>
      {variant === "sidebar" ? <span>Inbox</span> : null}
    </Link>
  );
}
