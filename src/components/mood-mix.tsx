import { MOODS } from "@/lib/journal";

/** How many days were spent in each mood, best first. */
export function MoodMix({ counts }: { counts: Map<number, number> }) {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return (
    <div className="stagger space-y-2">
      {[...MOODS].reverse().map((m) => {
        const n = counts.get(m.value) ?? 0;
        return (
          <div key={m.value} className="flex items-center gap-2">
            <span className="flex w-24 shrink-0 items-center gap-1.5 text-sm font-bold">
              <m.Icon size={15} aria-hidden /> {m.label}
            </span>
            <div className="h-4 flex-1 overflow-hidden rounded-full bg-soft">
              <div className="grow-x h-full rounded-full" style={{ background: m.color, width: total ? `${(n / total) * 100}%` : 0 }} />
            </div>
            <span className="w-8 text-right text-sm font-bold text-ink-soft">{n}</span>
          </div>
        );
      })}
    </div>
  );
}
