export type Tone = "primary" | "second" | "accent";

const AREAS: [string, Tone][] = [
  ["/journal", "second"],
  ["/pixels", "second"],
  ["/capsules", "second"],
  ["/notes", "accent"],
  ["/categories", "accent"],
];

/**
 * Like index tabs in a binder: writing about your days wears the companion color,
 * lists wear the warm one, everything else the theme's own. `data-tone` does the rest (globals.css).
 */
export function toneFor(path: string): Tone {
  return AREAS.find(([href]) => path === href || path.startsWith(`${href}/`))?.[1] ?? "primary";
}
