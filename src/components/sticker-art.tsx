// The ten journal stickers and sixteen forest finds, drawn by hand as SVG in the
// same flat, warm palette as the mascot. Colors are fixed on purpose: these are
// little objects, not interface, so they look the same in every theme.

import clsx from "clsx";
import type { ReactNode } from "react";
import type { CardKey } from "@/lib/cards";

const INK = "#4A3426";
const line = { stroke: INK, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const thin = { ...line, strokeWidth: 1.75, fill: "none" } as const;

const STICKERS: Record<CardKey, { paper: string; art: ReactNode }> = {
  bury_or_keep: {
    paper: "#DDEBC8",
    art: (
      <g {...line}>
        <path d="M14 45 Q32 33 50 45 L50 51 Q32 56 14 51Z" fill="#A8703F" />
        <path d="M32 39 V26" fill="none" />
        <path d="M32 29 Q21 29 20 18 Q31 18 32 29Z" fill="#7DB86A" />
        <path d="M32 26 Q33 14 45 14 Q45 26 32 26Z" fill="#9CCB7E" />
      </g>
    ),
  },
  weather_report: {
    paper: "#D3E8F5",
    art: (
      <g {...line}>
        <circle cx="39" cy="24" r="9" fill="#FFD166" />
        <path d="M20 42 a8 8 0 0 1 1-16 a11 11 0 0 1 20 3 a7 7 0 0 1 2 13Z" fill="#fff" />
        <path d="M24 48 l-2 5 M32 48 l-2 5 M40 48 l-2 5" stroke="#4C8DB8" fill="none" />
      </g>
    ),
  },
  lost_found: {
    paper: "#FBE3B5",
    art: (
      <g {...line}>
        <circle cx="28" cy="28" r="12" fill="#fff" />
        <path d="M37 37 L49 49" strokeWidth="6" />
        <path d="M24 25 q0-4 4-4 q4 0 4 3.5 q0 2.5-4 4.5 v1.5 M28 34.5 v.1" fill="none" />
      </g>
    ),
  },
  this_or_that: {
    paper: "#F9D7DC",
    art: (
      <g {...line}>
        <path d="M32 53 V13" fill="none" strokeWidth="4" />
        <path d="M32 16 H17 L11 21.5 L17 27 H32Z" fill="#fff" />
        <path d="M32 30 H47 L53 35.5 L47 41 H32Z" fill="#EE8C98" />
      </g>
    ),
  },
  pip_wrong: {
    paper: "#FFDDBF",
    art: (
      <g {...line}>
        <path d="M18 24 L15 10 L27 18 M46 24 L49 10 L37 18" fill="#E39B5C" />
        <circle cx="32" cy="33" r="17" fill="#E39B5C" />
        <ellipse cx="32" cy="40" rx="9" ry="7" fill="#FFE6C7" stroke="none" />
        <path d="M22 28 l6 6 M28 28 l-6 6" fill="none" />
        <circle cx="39" cy="31" r="2.5" fill={INK} stroke="none" />
        <path d="M28 43 q4-4 8 0" fill="none" />
      </g>
    ),
  },
  receipt: {
    paper: "#E4DDF3",
    art: (
      <g {...line}>
        <path d="M19 11 H45 V52 l-4.3-4 l-4.4 4 l-4.3-4 l-4.3 4 l-4.4-4 l-4.3 4Z" fill="#fff" />
        <path d="M25 20 H33 M38 20 h1 M25 27 H31 M38 27 h1 M25 36 H39" fill="none" strokeWidth="2" />
      </g>
    ),
  },
  forbidden_word: {
    paper: "#F6CFC4",
    art: (
      <g {...line}>
        <path d="M12 16 H52 V42 H32 L22 51 V42 H12Z" fill="#fff" />
        <path d="M20 29 H44" stroke="#C5523F" strokeWidth="7" strokeLinecap="butt" />
      </g>
    ),
  },
  ticket_stub: {
    paper: "#CFE6DA",
    art: (
      <g {...line} transform="rotate(-10 32 32)">
        <path d="M10 21 H54 V28 a4 4 0 0 0 0 8 V43 H10 V36 a4 4 0 0 0 0-8Z" fill="#F2B75B" />
        <path d="M40 22 V42" strokeDasharray="2.5 4" fill="none" />
        <path d="M18 29 H32 M18 35 H27" fill="none" />
      </g>
    ),
  },
  movie_title: {
    paper: "#D9DEE8",
    art: (
      <g {...line}>
        <rect x="13" y="27" width="38" height="24" rx="2" fill="#fff" />
        <path d="M13 26 L49 15 L51 22 L15 33Z" fill="#59657D" />
        <path d="M23 23 l5 5.5 M34 19.5 l5 5.5" stroke="#fff" fill="none" />
        <path d="M28 35 L38 40.5 L28 46Z" fill="#FFD166" />
      </g>
    ),
  },
  chain_letter: {
    paper: "#FCE9A9",
    art: (
      <g {...line}>
        <rect x="11" y="18" width="42" height="29" rx="2" fill="#fff" />
        <path d="M12 20 L32 36 L52 20" fill="none" />
        <circle cx="32" cy="37" r="6" fill="#D9634C" />
        <path d="M29.5 37 l2 2 l3.5-4" stroke="#fff" fill="none" strokeWidth="2" />
      </g>
    ),
  },
};

/** A die-cut sticker. `missing` leaves only the empty spot in the album. */
export function Sticker({ card, size = 72, missing, className }: { card: CardKey; size?: number; missing?: boolean; className?: string }) {
  const { paper, art } = STICKERS[card];
  if (missing)
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className={className}>
        <circle cx="32" cy="32" r="29" fill="none" stroke="var(--color-edge)" strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>
    );
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className={className}>
      <circle cx="32" cy="32" r="31" fill="#fff" stroke={INK} strokeOpacity="0.35" />
      <circle cx="32" cy="32" r="27.5" fill={paper} />
      <g transform="translate(32 32) scale(.86) translate(-32 -32)">{art}</g>
    </svg>
  );
}

const FIND_ART: Record<string, ReactNode> = {
  maple_leaf: (
    <g {...line}>
      <path d="M32 8 L37 18 L45 14 L43 25 L55 25 L47 33 L50 40 L36 40 L32 45 L28 40 L14 40 L17 33 L9 25 L21 25 L19 14 L27 18Z" fill="#E0703A" />
      <path d="M32 24 V57" fill="none" />
    </g>
  ),
  blue_feather: (
    <g {...line}>
      <path d="M18 48 Q14 24 46 9 Q55 32 26 46Z" fill="#6FA8DC" />
      <path d="M12 56 Q24 36 41 18" fill="none" />
      <path d="M27 36 L39 35 M31 29 L30 20" {...thin} />
    </g>
  ),
  pine_cone: (
    <g {...line}>
      <path d="M32 12 Q50 24 45 42 Q40 56 32 56 Q24 56 19 42 Q14 24 32 12Z" fill="#A0693D" />
      <path d="M23 24 Q32 32 41 24 M18 34 Q25 42 32 34 Q39 42 46 34 M21 45 Q27 51 32 45 Q37 51 43 45" {...thin} />
      <path d="M32 12 V7" fill="none" />
    </g>
  ),
  smooth_stone: (
    <g {...line}>
      <path d="M10 40 Q10 22 30 19 Q52 17 55 36 Q56 50 34 50 Q11 51 10 40Z" fill="#A9B2B5" />
      <path d="M20 31 Q26 25 35 25" stroke="#fff" fill="none" />
      <path d="M36 42 Q44 42 48 37" {...thin} />
    </g>
  ),
  old_button: (
    <g {...line}>
      <circle cx="32" cy="32" r="22" fill="#C65D57" />
      <circle cx="32" cy="32" r="15" {...thin} />
      <g fill="#fff"><circle cx="27" cy="27" r="2.5" /><circle cx="37" cy="27" r="2.5" /><circle cx="27" cy="37" r="2.5" /><circle cx="37" cy="37" r="2.5" /></g>
    </g>
  ),
  red_mushroom: (
    <g {...line}>
      <path d="M25 34 Q27 46 23 54 H41 Q37 46 39 34Z" fill="#FFF3DF" />
      <path d="M8 36 Q10 12 32 12 Q54 12 56 36 Q32 42 8 36Z" fill="#D8493F" />
      <g fill="#fff" stroke="none"><circle cx="22" cy="26" r="4" /><circle cx="38" cy="21" r="3.5" /><circle cx="45" cy="31" r="3" /></g>
    </g>
  ),
  rusty_key: (
    <g {...line} transform="rotate(-35 32 32)">
      <path d="M28 29 H56 V42 H50 V36 H46 V40 H41 V36 H28Z" fill="#B9713C" />
      <circle cx="19" cy="32" r="12" fill="#B9713C" />
      <circle cx="19" cy="32" r="5" fill="#fff" />
    </g>
  ),
  snail_shell: (
    <g {...line}>
      <path d="M8 50 Q10 46 16 46 L14 34 Q16 12 36 13 Q55 15 54 34 Q53 50 34 50Z" fill="#E7B98A" />
      <path d="M46 34 Q45 22 34 22 Q24 23 24 33 Q25 42 34 42 Q41 41 40 34 Q38 29 33 31" fill="none" />
    </g>
  ),
  ancient_coin: (
    <g {...line}>
      <path d="M32 9 Q55 10 55 32 Q54 55 33 55 Q9 55 9 33 Q9 10 32 9Z" fill="#C9A24B" />
      <circle cx="32" cy="32" r="17" {...thin} strokeDasharray="1 4" />
      <path d="M32 42 V27 M32 33 Q24 33 23 25 Q31 25 32 33 M32 30 Q33 22 41 22 Q41 30 32 30" fill="none" strokeWidth="2" />
    </g>
  ),
  broken_compass: (
    <g {...line}>
      <rect x="28" y="6" width="8" height="7" rx="2" fill="#8C97A8" />
      <circle cx="32" cy="35" r="22" fill="#8C97A8" />
      <circle cx="32" cy="35" r="16" fill="#fff" />
      <path d="M25 43 L30 32 L39 27 L34 38Z" fill="#D8493F" />
      <path d="M42 22 L38 29 L44 33 L40 41" {...thin} />
    </g>
  ),
  unsigned_letter: (
    <g {...line}>
      <path d="M15 9 H42 L51 18 V55 H15Z" fill="#FBF0D4" />
      <path d="M42 9 V18 H51" fill="none" />
      <path d="M23 25 H43 M23 32 H43 M23 39 H35" {...thin} />
      <path d="M31 48 H43" {...thin} strokeDasharray="2 3.5" />
    </g>
  ),
  little_bell: (
    <g {...line}>
      <circle cx="32" cy="11" r="4" fill="none" />
      <circle cx="32" cy="50" r="5" fill="#8A6A2B" />
      <path d="M32 15 Q46 17 46 33 Q46 42 53 47 H11 Q18 42 18 33 Q18 17 32 15Z" fill="#E8B93E" />
      <path d="M25 27 Q26 22 31 21" stroke="#fff" fill="none" />
    </g>
  ),
  golden_acorn: (
    <g {...line}>
      <path d="M17 30 Q17 47 32 56 Q47 47 47 30Z" fill="#FFCB3D" />
      <path d="M12 30 Q12 15 32 15 Q52 15 52 30 Q32 35 12 30Z" fill="#C98A16" />
      <path d="M32 15 V8" fill="none" strokeWidth="4" />
      <path d="M24 37 Q24 43 28 47" stroke="#fff" fill="none" />
    </g>
  ),
  star_fragment: (
    <g {...line}>
      <path d="M31 8 L37 24 L54 25 L42 36 L36 32 L31 41 L25 38 L17 53 L20 35 L8 25 L25 23Z" fill="#9FC5F0" />
      <path d="M31 17 L30 28 L20 28 M30 28 L36 32" {...thin} />
    </g>
  ),
  torn_map: (
    <g {...line}>
      <path d="M10 17 L25 11 L39 17 L54 12 L51 24 L55 31 L50 39 L54 48 L39 53 L25 47 L10 52Z" fill="#EBD3A0" />
      <path d="M25 11 V47 M39 17 V53" {...thin} />
      <path d="M16 41 Q22 30 31 36 T43 28" stroke="#B9482F" fill="none" strokeDasharray="3 4" />
      <path d="M42 20 l6 6 M48 20 l-6 6" stroke="#B9482F" fill="none" />
    </g>
  ),
  squirrel_portrait: (
    <g {...line}>
      <rect x="11" y="7" width="42" height="50" rx="2" fill="#B4854A" />
      <rect x="17" y="13" width="30" height="38" fill="#DCE5D2" />
      <path d="M24 33 L23 21 L30 27 H34 L41 21 L40 33 Q41 42 32 42 Q23 42 24 33Z" fill="#6E5748" />
      <path d="M18 51 Q20 42 32 42 Q44 42 46 51Z" fill="#6E5748" />
      <path d="M26 33 H38" stroke="#fff" fill="none" />
    </g>
  ),
};

export function FindArt({ item, size = 56, className }: { item: string; size?: number; className?: string }) {
  return (
    // White die-cut backing, so the dark outline stays readable on dark paper.
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className={clsx("rounded-paper bg-[#FFFDF7]", className)}>
      <g transform="translate(32 32) scale(.84) translate(-32 -32)">{FIND_ART[item]}</g>
    </svg>
  );
}
