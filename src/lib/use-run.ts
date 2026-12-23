"use client";

import { useCallback, useTransition } from "react";

/**
 * Tracks work a handler already started. Pass it the handler's return value: a promise
 * counts as pending until it settles, along with any navigation it triggered. Failures
 * reach the nearest error boundary instead of disappearing.
 */
export function useRun(): [pending: boolean, run: <T>(result: T) => T] {
  const [pending, start] = useTransition();
  const run = useCallback(<T,>(result: T) => {
    if (result instanceof Promise)
      start(async () => {
        await result;
      });
    return result;
  }, []);
  return [pending, run];
}
