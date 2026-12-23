"use client";

import clsx from "clsx";
import NextLink, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { Spinner } from "./ui";

/** Sits on top of the link, so it never moves what is around it. */
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-hidden
      className="link-pending pointer-events-none absolute left-1/2 top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-edge bg-card text-ink"
    >
      <Spinner />
    </span>
  ) : null;
}

const depth = (path: string) => path.split(/[?#]/)[0].split("/").filter(Boolean).length;

/** next/link that shows a spinner while the next page is on its way, and knows which way that page lies. */
export default function Link({ className, children, ...rest }: ComponentProps<typeof NextLink>) {
  const steps = depth(String(rest.href)) - depth(usePathname());
  return (
    <NextLink
      className={clsx("relative", className)}
      transitionTypes={steps ? [steps > 0 ? "nav-forward" : "nav-back"] : undefined}
      {...rest}
    >
      {children}
      <Pending />
    </NextLink>
  );
}
