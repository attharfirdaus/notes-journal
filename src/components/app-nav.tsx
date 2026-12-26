"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  BookHeart,
  Ellipsis,
  Grid3x3,
  Hourglass,
  House,
  NotebookPen,
  Settings,
  Tags,
  Timer,
} from "lucide-react";
import { turnTo } from "./page-motion";
import { NotificationBell, useNotificationPoller } from "./notification-bell";
import { toneFor } from "@/lib/tones";
import { ServiceWorker } from "./service-worker";
import { Wordmark } from "./wordmark";

const PRIMARY = [
  { href: "/home", label: "Home", icon: House },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/journal", label: "Journal", icon: BookHeart },
  { href: "/focus", label: "Focus", icon: Timer },
];
const SECONDARY = [
  { href: "/pixels", label: "Year in Pixels", icon: Grid3x3 },
  { href: "/capsules", label: "Time Capsules", icon: Hourglass },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`);
}

/**
 * Spinner shown while a navigation is in flight. Must render inside a <Link>.
 * Prefetched routes commit instantly and skip this entirely; it only appears
 * on a slow connection. Kept a fixed size and toggled by opacity so it can
 * never shift the layout.
 */
function NavSpinner({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={clsx(
        "pointer-events-none inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent transition-opacity duration-150",
        pending ? "animate-spin opacity-70" : "opacity-0",
        className,
      )}
    />
  );
}

export function AppNav() {
  const path = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = SECONDARY.some((s) => isActive(path, s.href));
  const unread = useNotificationPoller();

  return (
    <>
      <ServiceWorker />
      {/* Desktop sidebar */}
      <aside style={{ viewTransitionName: "sidebar" }} className="nav-icons sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-line bg-card p-4 md:flex">
        <Link href="/home" className="mb-4 px-3 text-[1.7rem]">
          <Wordmark />
        </Link>
        {[...PRIMARY, ...SECONDARY].map((item) => {
          const active = isActive(path, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              transitionTypes={turnTo(path, item.href)}
              data-tone={toneFor(item.href)}
              className={clsx(
                "relative flex items-center gap-3 rounded-paper px-3 py-2.5 font-bold transition",
                active ? "text-ink" : "text-ink-soft hover:bg-soft hover:text-ink",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-paper border border-tone-text/40 bg-tone-soft"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              ) : null}
              <span className={clsx("relative -my-1 inline-flex rounded-paper p-1.5 text-tone-text", active ? "pop-in bg-card" : "bg-tone-soft")}>
                <Icon size={18} aria-hidden />
              </span>
              <span className="relative flex-1">{item.label}</span>
              <NavSpinner className="relative" />
            </Link>
          );
        })}
        <div className="mt-auto">
          <NotificationBell variant="sidebar" unread={unread} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <header
        className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-line bg-card px-4 md:hidden"
        style={{ viewTransitionName: "top-bar", paddingTop: "env(safe-area-inset-top)", height: "calc(3.5rem + env(safe-area-inset-top))" }}
      >
        <Link href="/home" className="inline-flex min-h-11 items-center text-2xl">
          <Wordmark />
        </Link>
        <NotificationBell variant="topbar" unread={unread} />
      </header>

      {/* Mobile bottom nav */}
      <nav
        className="nav-icons fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card px-2 pt-1.5 md:hidden"
        style={{ viewTransitionName: "tab-bar", paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
        aria-label="Main"
      >
        <ul className="flex items-center justify-around">
          {PRIMARY.map((item) => {
            const active = isActive(path, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  transitionTypes={turnTo(path, item.href)}
                  data-tone={toneFor(item.href)}
                  className={clsx(
                    "relative flex w-16 flex-col items-center gap-0.5 rounded-paper py-1.5 text-[11px] font-bold",
                    active ? "text-ink" : "text-ink-soft",
                  )}
                >
                  {active ? (
                    <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-paper border border-tone-text/40 bg-tone-soft" />
                  ) : null}
                  <Icon size={22} className={clsx("relative text-tone-text", active && "pop-in")} />
                  <span className="relative">{item.label}</span>
                  {/* Out of flow so it can never shift the label off centre. */}
                  <NavSpinner className="absolute right-1 top-1 h-2.5 w-2.5" />
                </Link>
              </li>
            );
          })}
          <li className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={clsx(
                "relative flex w-16 flex-col items-center gap-0.5 rounded-paper py-1.5 text-[11px] font-bold",
                moreActive || moreOpen ? "text-ink" : "text-ink-soft",
              )}
            >
              {moreActive ? <span className="absolute inset-0 rounded-paper border border-line bg-soft" /> : null}
              <Ellipsis size={22} className="relative" />
              <span className="relative">More</span>
            </button>
            {moreOpen ? (
              <>
                <button
                  aria-label="Close menu"
                  className="fixed inset-0 -z-10 cursor-default"
                  onClick={() => setMoreOpen(false)}
                />
                <motion.ul
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute bottom-16 right-0 w-56 rounded-paper border border-edge bg-card p-2 shadow-lift"
                >
                  {SECONDARY.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          transitionTypes={turnTo(path, item.href)}
                          data-tone={toneFor(item.href)}
                          className={clsx(
                            "flex items-center gap-3 rounded-paper px-3 py-2.5 font-bold",
                            isActive(path, item.href) ? "bg-tone-soft" : "hover:bg-soft",
                          )}
                        >
                          <Icon size={18} className="text-tone-text" /> {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </motion.ul>
              </>
            ) : null}
          </li>
        </ul>
      </nav>
    </>
  );
}
