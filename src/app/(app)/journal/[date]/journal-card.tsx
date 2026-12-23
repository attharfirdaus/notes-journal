"use client";

import clsx from "clsx";
import { useId, useState, type ReactNode } from "react";
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Pencil, Plus, Shuffle, Sun, X, type LucideIcon } from "lucide-react";
import { Sticker } from "@/components/sticker-art";
import { Button, IconButton, Textarea } from "@/components/ui";
import {
  CARD_KEYS, cardDef, dealCards, FIELD_MAX, ITEM_MAX, MARK_MAX, MAX_ITEMS, missingPart, pairOptions, usesWord, withPet,
  type CardData, type CardField, type CardItem, type CardKey,
} from "@/lib/cards";

const inputClass =
  "h-11 w-full min-w-0 rounded-paper border border-edge bg-card px-3 text-[16px] text-ink outline-none transition placeholder:text-ink-soft focus:border-primary-text";

/** Same look as the feelings chips, for a single or a two-way choice. */
function Choice({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={clsx(
        "min-h-9 rounded-full border px-3 py-1 text-sm font-bold transition hover:border-ink active:brightness-95 pointer-coarse:min-h-11 pointer-coarse:min-w-11",
        on ? "border-primary-text bg-primary/25 text-ink" : "border-edge bg-card text-ink-soft",
      )}
    >
      {children}
    </button>
  );
}

// ── Choosing ───────────────────────────────────────────────

export function CardPicker({
  mood,
  date,
  petName,
  onPick,
  onWrite,
}: {
  mood: number;
  date: string;
  petName: string;
  onPick: (key: CardKey) => void;
  onWrite: () => void;
}) {
  const [round, setRound] = useState(0);
  const [all, setAll] = useState(false);
  const hand = all ? CARD_KEYS : dealCards(mood, date, round);
  const intro =
    mood <= 2
      ? "Rough one. Pick whichever feels lightest."
      : mood === 3
        ? "An ordinary day. There's always something odd in it."
        : "A good one! Let's keep it.";

  return (
    <section aria-labelledby="card-picker">
      <h2 id="card-picker" className="font-display text-xl font-bold">
        {all ? "All ten cards" : "Pick a card for this page"}
      </h2>
      <p className="hand mt-1 text-ink">{intro}</p>
      <ul className="deal mt-3 grid gap-3 sm:grid-cols-3">
        {hand.map((key) => {
          const def = cardDef(key);
          return (
            // A new round is a new deal, even for a card that came back.
            <li key={`${round}-${key}`}>
              <button
                type="button"
                onClick={() => onPick(key)}
                className="lift flex h-full w-full items-center gap-3 rounded-paper border border-edge bg-card p-3 text-left transition hover:border-ink hover:bg-soft active:brightness-95 sm:flex-col sm:items-start sm:p-4"
              >
                <Sticker card={key} size={60} className="sway shrink-0" />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-bold leading-tight">{withPet(def.name, petName)}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{withPet(def.blurb, petName)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {all ? null : (
          <Button size="sm" variant="soft" onClick={() => setRound((r) => r + 1)}>
            <Shuffle size={15} aria-hidden /> Shuffle
          </Button>
        )}
        <Button size="sm" variant="soft" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? "Back to three" : "See all ten"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onWrite}>
          <Pencil size={15} aria-hidden /> Just write
        </Button>
      </div>
    </section>
  );
}

// ── Filling in ─────────────────────────────────────────────

export function CardForm({
  card,
  data,
  petName,
  onChange,
  onDone,
  onSwitch,
}: {
  card: CardKey;
  data: CardData;
  petName: string;
  onChange: (d: CardData) => void;
  onDone: () => void;
  onSwitch: () => void;
}) {
  const def = cardDef(card);
  const [tried, setTried] = useState(false);
  const missing = missingPart(card, data);
  const setField = (key: string, value: string) => onChange({ ...data, fields: { ...data.fields, [key]: value } });
  const setItems = (items: CardItem[]) => onChange({ ...data, items });

  return (
    <section className="land tape rounded-paper border border-line bg-card p-4 pt-6 sm:p-6" aria-labelledby="card-title">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="card-title" className="font-display text-2xl font-bold leading-tight">
            {withPet(def.name, petName)}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{withPet(def.blurb, petName)}</p>
        </div>
        <Button size="sm" variant="soft" onClick={onSwitch} className="shrink-0">
          Change card
        </Button>
      </div>

      <div className="mt-5 space-y-5">
        {card === "pip_wrong" ? <Given label={`${petName}'s theory`}>{data.fields.guess}</Given> : null}
        {card === "chain_letter" ? <Given label="You were asked">{data.fields.asked}</Given> : null}
        {card === "forbidden_word" ? <Given label="Not allowed today">{data.fields.word}</Given> : null}

        {card === "bury_or_keep" || card === "receipt" ? <Lines card={card} items={data.items} onChange={setItems} /> : null}
        {card === "this_or_that" ? (
          <ol className="space-y-3">
            {data.items.map((item, i) => (
              <li key={item.text} className="grid grid-cols-2 gap-2" role="group" aria-label={item.text}>
                {pairOptions(item).map((o) => (
                  <Choice
                    key={o}
                    on={item.mark === o}
                    onClick={() => setItems(data.items.map((x, j) => (j === i ? { ...x, mark: o } : x)))}
                  >
                    {o}
                  </Choice>
                ))}
              </li>
            ))}
          </ol>
        ) : null}

        {def.fields.map((f) => (
          <Field key={f.key} field={f} value={data.fields[f.key] ?? ""} onChange={(v) => setField(f.key, v)} />
        ))}
        {card === "forbidden_word" && usesWord(data.fields.story ?? "", data.fields.word ?? "") ? (
          <p role="status" className="hand text-ink">
            Hey! You said &quot;{data.fields.word}&quot;. Can you sneak around it?
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button onClick={() => (missing ? setTried(true) : onDone())}>Stick it on the page</Button>
        <p role="alert" className="text-sm font-bold text-danger">
          {tried && missing ? `${missing} first.` : ""}
        </p>
      </div>
    </section>
  );
}

function Given({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-paper bg-soft p-4">
      <p className="text-sm font-bold text-ink-soft">{label}</p>
      <p className="hand mt-1 break-words text-ink">{children}</p>
    </div>
  );
}

function Field({ field, value, onChange }: { field: CardField; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const label = (
    <>
      {field.label}
      {field.optional ? <span className="font-semibold text-ink-soft"> (optional)</span> : null}
    </>
  );
  if (field.choices)
    return (
      <div role="group" aria-labelledby={id}>
        <p id={id} className="mb-1.5 font-bold">{label}</p>
        <div className="flex flex-wrap gap-2">
          {field.choices.map((c) => (
            <Choice key={c} on={value === c} onClick={() => onChange(value === c ? "" : c)}>
              {c}
            </Choice>
          ))}
        </div>
      </div>
    );
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">{label}</label>
      {field.long ? (
        <Textarea
          id={id}
          rows={5}
          value={value}
          maxLength={FIELD_MAX}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="resize-y text-[16px]! leading-relaxed"
        />
      ) : (
        <input
          id={id}
          value={value}
          maxLength={ITEM_MAX}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      )}
    </div>
  );
}

function Lines({ card, items, onChange }: { card: "bury_or_keep" | "receipt"; items: CardItem[]; onChange: (items: CardItem[]) => void }) {
  const receipt = card === "receipt";
  const set = (i: number, patch: Partial<CardItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div role="group" aria-label={receipt ? "Receipt lines" : "Things from today"}>
      <p className="mb-1.5 font-bold">{receipt ? "What you got, and what it cost" : "Things from today"}</p>
      <ul className="space-y-3 sm:space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <input
              value={item.text}
              maxLength={ITEM_MAX}
              onChange={(e) => set(i, { text: e.target.value })}
              aria-label={receipt ? `Line ${i + 1}, item` : `Thing ${i + 1}`}
              placeholder={receipt ? ["Awkward small talk", "Long walk home"][i] : ["The argument at lunch", "Warm soup"][i]}
              className={clsx(inputClass, "basis-full sm:flex-1 sm:basis-0")}
            />
            {receipt ? (
              <input
                value={item.mark}
                maxLength={MARK_MAX}
                onChange={(e) => set(i, { mark: e.target.value })}
                aria-label={`Line ${i + 1}, cost`}
                placeholder={["10 minutes", "Free"][i] ?? "Cost"}
                className={clsx(inputClass, "flex-1 sm:w-36 sm:flex-none")}
              />
            ) : (
              <span className="flex flex-1 gap-2 sm:flex-none" role="group" aria-label={`Keep or bury thing ${i + 1}`}>
                <Choice on={item.mark !== "bury"} onClick={() => set(i, { mark: "keep" })}>Keep</Choice>
                <Choice on={item.mark === "bury"} onClick={() => set(i, { mark: "bury" })}>Bury</Choice>
              </span>
            )}
            <IconButton label={`Remove line ${i + 1}`} disabled={items.length === 1} onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <X size={18} aria-hidden />
            </IconButton>
          </li>
        ))}
      </ul>
      {items.length < MAX_ITEMS ? (
        <Button size="sm" variant="soft" className="mt-3" onClick={() => onChange([...items, { text: "", mark: receipt ? "" : "keep" }])}>
          <Plus size={16} aria-hidden /> Add a line
        </Button>
      ) : null}
    </div>
  );
}

// ── On the page ────────────────────────────────────────────

const SKY_ICONS: Record<string, LucideIcon> = {
  Sunny: Sun, "Partly cloudy": CloudSun, Overcast: Cloud, Rain: CloudRain, Storm: CloudLightning, Fog: CloudFog,
};

export function CardPage({ card, data, petName, onEdit }: { card: CardKey; data: CardData; petName: string; onEdit: () => void }) {
  return (
    <section aria-label={withPet(cardDef(card).name, petName)}>
      <div className="land tape relative rounded-paper border border-line bg-card p-5 pt-7 sm:p-8">
        <Sticker card={card} size={84} className="stamp absolute -right-2 -top-5 rotate-6 sm:-right-4" />
        <div className="break-words pr-14 sm:pr-16">
          <CardBody card={card} data={data} petName={petName} />
        </div>
      </div>
      <div className="mt-3">
        <Button size="sm" variant="soft" onClick={onEdit}>
          <Pencil size={15} aria-hidden /> Edit card
        </Button>
      </div>
    </section>
  );
}

function Small({ children }: { children: ReactNode }) {
  return <p className="text-sm font-bold text-ink-soft">{children}</p>;
}
const Text = ({ children }: { children: ReactNode }) => <p className="whitespace-pre-wrap leading-relaxed">{children}</p>;

function CardBody({ card, data, petName }: { card: CardKey; data: CardData; petName: string }) {
  const f = data.fields;
  const items = data.items.filter((i) => i.text.trim());
  switch (card) {
    case "bury_or_keep": {
      const keep = items.filter((i) => i.mark !== "bury");
      const bury = items.filter((i) => i.mark === "bury");
      return (
        <div className="space-y-4">
          {keep.length ? (
            <div>
              <Small>Kept</Small>
              <ul className="mt-1 space-y-1 font-display text-xl font-bold">{keep.map((i, n) => <li key={n}>{i.text}</li>)}</ul>
            </div>
          ) : null}
          {bury.length ? (
            // Under the ground line: still readable, no longer in the way.
            <div className="border-t-4 border-dotted border-edge pt-3 text-ink-soft">
              <Small>Buried</Small>
              <ul className="mt-1 space-y-1 text-sm">{bury.map((i, n) => <li key={n}>{i.text}</li>)}</ul>
            </div>
          ) : null}
        </div>
      );
    }
    case "weather_report": {
      const Sky = SKY_ICONS[f.sky] ?? Cloud;
      return (
        <div className="space-y-3">
          <p className="flex items-center gap-3 font-display text-3xl font-bold">
            <Sky size={40} className="shrink-0 text-primary-text" aria-hidden /> {f.sky}
          </p>
          <Text>{f.report}</Text>
          {f.tomorrow ? <div><Small>Tomorrow</Small><Text>{f.tomorrow}</Text></div> : null}
        </div>
      );
    }
    case "lost_found":
      return (
        <div className="space-y-3">
          <div><Small>Lost</Small><p className="font-display text-3xl font-bold leading-tight">{f.lost}</p></div>
          <div><Small>Last seen</Small><Text>{f.seen}</Text></div>
          {f.found ? <div className="border-t-2 border-dashed border-edge pt-3"><Small>Found instead</Small><Text>{f.found}</Text></div> : null}
        </div>
      );
    case "this_or_that":
      return (
        <div className="space-y-3">
          <ul className="space-y-1.5">
            {data.items.map((i) => (
              <li key={i.text}>
                <span className="font-display text-xl font-bold">{i.mark}</span>
                <span className="text-sm text-ink-soft"> over {pairOptions(i).find((o) => o !== i.mark)?.toLowerCase()}</span>
              </li>
            ))}
          </ul>
          {f.note ? <Text>{f.note}</Text> : null}
        </div>
      );
    case "pip_wrong":
      return (
        <div className="space-y-3">
          <div><Small>{petName} said</Small><p className="hand text-ink-soft line-through">{f.guess}</p></div>
          <div><Small>What really happened</Small><Text>{f.truth}</Text></div>
        </div>
      );
    case "receipt":
      return (
        <div className="max-w-sm">
          <ul className="space-y-1.5">
            {items.map((i, n) => (
              <li key={n} className="flex items-baseline gap-2">
                <span className="min-w-0">{i.text}</span>
                <span className="min-w-4 flex-1 border-b-2 border-dotted border-edge" aria-hidden />
                <span className="max-w-[50%] text-right font-bold">{i.mark || "Free"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-baseline justify-between gap-3 border-t-2 border-dashed border-edge pt-3 font-display text-xl font-bold">
            <span>Total</span>
            <span className="min-w-0 text-right">{f.total}</span>
          </p>
        </div>
      );
    case "forbidden_word":
      return (
        <div className="space-y-3">
          <Small>A day without the word &quot;{f.word}&quot;</Small>
          <Text>{f.story}</Text>
        </div>
      );
    case "ticket_stub":
      return (
        <div className="space-y-3">
          <div><Small>Admit one</Small><p className="font-display text-3xl font-bold leading-tight">{f.event}</p></div>
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            <Fact label="Venue">{f.venue}</Fact>
            {f.seat ? <Fact label="Seat">{f.seat}</Fact> : null}
            <Fact label="Rating">{f.stars} out of 5</Fact>
          </dl>
          {f.memory ? <div className="border-t-2 border-dashed border-edge pt-3"><Text>{f.memory}</Text></div> : null}
        </div>
      );
    case "movie_title":
      return (
        <div className="space-y-3">
          <Small>{f.genre}</Small>
          <p className="font-display text-4xl font-bold leading-tight">{f.title}</p>
          <Text>{f.plot}</Text>
        </div>
      );
    case "chain_letter":
      return (
        <div className="space-y-3">
          <p className="hand text-ink">{f.asked}</p>
          <Text>{f.answer}</Text>
          <div className="border-t-2 border-dashed border-edge pt-3"><Small>For next time</Small><p className="hand mt-1">{f.question}</p></div>
        </div>
      );
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold text-ink-soft">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
