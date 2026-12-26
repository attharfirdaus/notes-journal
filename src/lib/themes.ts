import type { ThemeId, Vibe } from "./types";

type Palette = {
  bg: string;
  soft: string;
  card: string;
  ink: string;
  inkSoft: string;
  primary: string;
  primaryInk: string;
  /** Light mode only: the primary hue darkened to 4.5:1 on bg, soft and card. */
  primaryText?: string;
  /** The companion: a contrasting hue for the journal side of the app. */
  second: string;
  /** Paper tinted with the companion, for tiles and selected chips. */
  secondSoft: string;
  /** Light mode only, like primaryText. Also 4.5:1 on secondSoft. */
  secondText?: string;
  /** The warm light: tape, flames, and the notes side of the app. */
  accent: string;
  accentSoft: string;
  accentText?: string;
  line: string;
  pet: string;
  petDark: string;
  petBelly: string;
};

export type Theme = { id: ThemeId; name: string; light: Palette; dark: Palette };

export const THEMES: Theme[] = [
  {
    // Orange stays in charge; a clear morning sky cools it and sunflower lights it.
    id: "sunny",
    name: "Sunny Pastel",
    light: {
      bg: "#FFF8E7",
      soft: "#FFEFC7",
      card: "#FFFFFF",
      ink: "#3B2F2A",
      inkSoft: "#6E5D52",
      primary: "#FF8A3D",
      primaryText: "#A84A0B",
      primaryInk: "#2B1A0E",
      second: "#4FA3D9",
      secondSoft: "#DCEEFA",
      secondText: "#1F5F8C",
      accent: "#FFD166",
      accentSoft: "#FFF0BF",
      accentText: "#7A5600",
      line: "#F1E1BD",
      pet: "#E39B5C",
      petDark: "#A8652E",
      petBelly: "#FFE6C7",
    },
    dark: {
      bg: "#1F1A14",
      soft: "#2A231A",
      card: "#30281E",
      ink: "#FFF3DC",
      inkSoft: "#D2BFA0",
      primary: "#FFA25C",
      primaryInk: "#1F1408",
      second: "#7CC4F0",
      secondSoft: "#1D3240",
      accent: "#FFD166",
      accentSoft: "#40341A",
      line: "#4A3D2C",
      pet: "#E39B5C",
      petDark: "#A8652E",
      petBelly: "#FFE6C7",
    },
  },
  {
    // Blue stays in charge; coral is its warm opposite and sand is the shore.
    id: "ocean",
    name: "Ocean Breeze",
    light: {
      bg: "#EEF8FF",
      soft: "#DCEFFD",
      card: "#FFFFFF",
      ink: "#16324F",
      inkSoft: "#4B6886",
      primary: "#38BDF8",
      primaryText: "#0B6796",
      primaryInk: "#08243A",
      second: "#FF8A73",
      secondSoft: "#FFE3DC",
      secondText: "#A63A24",
      accent: "#FFD27A",
      accentSoft: "#FFF1D0",
      accentText: "#7A5410",
      line: "#CBE3F5",
      pet: "#7AAFE0",
      petDark: "#3F76AB",
      petBelly: "#E3F2FF",
    },
    dark: {
      bg: "#0B1B2B",
      soft: "#10263A",
      card: "#132B42",
      ink: "#E6F4FF",
      inkSoft: "#A3BED8",
      primary: "#4CC9FF",
      primaryInk: "#061828",
      second: "#FF9E8A",
      secondSoft: "#43262A",
      accent: "#FFD88F",
      accentSoft: "#3A3428",
      line: "#22405C",
      pet: "#7AAFE0",
      petDark: "#3F76AB",
      petBelly: "#E3F2FF",
    },
  },
  {
    // Green stays in charge; wild berries break it up and honey warms it.
    id: "forest",
    name: "Forest Cozy",
    light: {
      bg: "#F2F7EE",
      soft: "#E2EFD8",
      card: "#FFFFFF",
      ink: "#1F3324",
      inkSoft: "#526A57",
      primary: "#5DBB63",
      primaryText: "#2B6E31",
      primaryInk: "#0D210F",
      second: "#E07A9B",
      secondSoft: "#FBE0E8",
      secondText: "#A12F56",
      accent: "#F0B24A",
      accentSoft: "#FBEBC9",
      accentText: "#80520A",
      line: "#D0E2C4",
      pet: "#C98B5A",
      petDark: "#8C5A33",
      petBelly: "#F6E3CF",
    },
    dark: {
      bg: "#121C14",
      soft: "#17251A",
      card: "#1C2C20",
      ink: "#E8F5E4",
      inkSoft: "#A9C2AC",
      primary: "#74D17A",
      primaryInk: "#0B170C",
      second: "#F09AB5",
      secondSoft: "#3E222C",
      accent: "#F4C06A",
      accentSoft: "#3A3019",
      line: "#2C4230",
      pet: "#C98B5A",
      petDark: "#8C5A33",
      petBelly: "#F6E3CF",
    },
  },
  {
    // Pink stays in charge; aqua is its fresh opposite and lemon is the wrapper.
    id: "candy",
    name: "Candy Pop",
    light: {
      bg: "#FFF0F7",
      soft: "#FFDFEE",
      card: "#FFFFFF",
      ink: "#4A1D3A",
      inkSoft: "#814E6F",
      primary: "#FF6FB5",
      primaryText: "#B3125F",
      primaryInk: "#34061F",
      second: "#4CCFE6",
      secondSoft: "#D5F5FA",
      secondText: "#0B6473",
      accent: "#FFD84D",
      accentSoft: "#FFF3BF",
      accentText: "#735600",
      line: "#F6CBE0",
      pet: "#F29BC0",
      petDark: "#C25D8A",
      petBelly: "#FFE8F2",
    },
    dark: {
      bg: "#22121D",
      soft: "#2D1826",
      card: "#351C2D",
      ink: "#FFE6F3",
      inkSoft: "#DBA9C6",
      primary: "#FF85C2",
      primaryInk: "#240A18",
      second: "#7FE3F7",
      secondSoft: "#17343F",
      accent: "#FFE07A",
      accentSoft: "#3E3420",
      line: "#4F2A43",
      pet: "#F29BC0",
      petDark: "#C25D8A",
      petBelly: "#FFE8F2",
    },
  },
  {
    // Violet stays in charge; an aurora glows against it and the moon is gold.
    id: "midnight",
    name: "Midnight Dream",
    light: {
      bg: "#F1F0FF",
      soft: "#E3E0FF",
      card: "#FFFFFF",
      ink: "#221E4A",
      inkSoft: "#57528A",
      primary: "#8B7CF6",
      primaryText: "#5340C4",
      primaryInk: "#120E33",
      second: "#3FD3BC",
      secondSoft: "#D3F7F0",
      secondText: "#0B6658",
      accent: "#FFC75F",
      accentSoft: "#FFEFCB",
      accentText: "#7D5200",
      line: "#D6D2FA",
      pet: "#9D8CF0",
      petDark: "#6552C4",
      petBelly: "#EEEAFF",
    },
    dark: {
      bg: "#0E0B24",
      soft: "#151133",
      card: "#1B163F",
      ink: "#ECEAFF",
      inkSoft: "#ACA7DB",
      primary: "#A594FF",
      primaryInk: "#0E0B24",
      second: "#5EEAD4",
      secondSoft: "#123640",
      accent: "#FFD58A",
      accentSoft: "#352B33",
      line: "#2E2863",
      pet: "#9D8CF0",
      petDark: "#6552C4",
      petBelly: "#EEEAFF",
    },
  },
];

export const VIBES: { id: Vibe; name: string }[] = [
  { id: "none", name: "Calm" },
  { id: "bubbles", name: "Bubbles" },
  { id: "leaves", name: "Falling leaves" },
  { id: "stars", name: "Starry night" },
  { id: "rain", name: "Rainy day" },
];

function vars(p: Palette, dark: boolean): string {
  return [
    // How much of a note's pastel color bleeds into its card.
    `--note-mix:${dark ? "20%" : "55%"}`,
    `--bg:${p.bg}`,
    `--soft:${p.soft}`,
    `--card:${p.card}`,
    `--ink:${p.ink}`,
    `--ink-soft:${p.inkSoft}`,
    `--primary:${p.primary}`,
    `--primary-ink:${p.primaryInk}`,
    // On dark paper the primary itself is light enough to read.
    `--primary-text:${p.primaryText ?? p.primary}`,
    `--danger:${dark ? "#FF9B91" : "#B3261E"}`,
    `--danger-ink:${dark ? "#3A0B07" : "#FFFFFF"}`,
    `--second:${p.second}`,
    `--second-soft:${p.secondSoft}`,
    `--second-text:${p.secondText ?? p.second}`,
    `--accent:${p.accent}`,
    `--accent-soft:${p.accentSoft}`,
    `--accent-text:${p.accentText ?? p.accent}`,
    `--line:${p.line}`,
    `--pet:${p.pet}`,
    `--pet-dark:${p.petDark}`,
    `--pet-belly:${p.petBelly}`,
  ].join(";");
}

/** CSS for every theme × mode. Rendered once in the root layout. */
export function themeCss(): string {
  return THEMES.map((t) => {
    const light = vars(t.light, false);
    const dark = vars(t.dark, true);
    return [
      `[data-theme="${t.id}"]{${light};color-scheme:light}`,
      `[data-theme="${t.id}"][data-mode="dark"]{${dark};color-scheme:dark}`,
      `@media (prefers-color-scheme: dark){[data-theme="${t.id}"][data-mode="system"]{${dark};color-scheme:dark}}`,
    ].join("\n");
  }).join("\n");
}

/** The dots that stand for a theme in the pickers. */
export function swatches(t: Theme): string[] {
  return [t.light.primary, t.light.second, t.light.accent, t.dark.bg];
}

export function themeById(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
