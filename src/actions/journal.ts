"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authed } from "@/lib/auth";
import { CARD_KEYS, cardToText, FIELD_MAX, ITEM_MAX, MARK_MAX, MAX_ITEMS, missingPart } from "@/lib/cards";
import { FEELINGS } from "@/lib/journal";
import type { ActionResult, StreakInfo } from "@/lib/types";

const CardAnswers = z.object({
  fields: z.record(z.string().max(24), z.string().max(FIELD_MAX)).refine((f) => Object.keys(f).length <= 10),
  items: z.array(z.object({ text: z.string().max(ITEM_MAX), mark: z.string().max(MARK_MAX) })).max(MAX_ITEMS),
  done: z.boolean(),
});

const Entry = z.object({
  entry_date: z.iso.date(),
  content: z.string().max(20000),
  mood: z.int().min(1).max(5).nullable(),
  feelings: z.array(z.enum(FEELINGS)).max(10),
  prompt: z.string().max(200).nullable(),
  card: z.enum(CARD_KEYS).nullable(),
  card_data: CardAnswers.nullable(),
});

export async function saveJournal(
  input: z.infer<typeof Entry>,
): Promise<ActionResult<{ id: string; streak: StreakInfo; created: boolean }>> {
  const parsed = Entry.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase } = await authed();
  const e = parsed.data;
  if (e.card && e.card_data) {
    e.content = cardToText(e.card, e.card_data);
    // A sticker is only worth something if the card was really finished.
    e.card_data.done = e.card_data.done && missingPart(e.card, e.card_data) === null;
  } else {
    e.card = e.card_data = null;
  }

  const { data: existing } = await supabase
    .from("journal_entries")
    .select("id")
    .eq("entry_date", e.entry_date)
    .maybeSingle();
  let id: string;
  if (existing) {
    const { error } = await supabase
      .from("journal_entries")
      .update({
        content: e.content,
        mood: e.mood,
        feelings: e.feelings,
        prompt: e.prompt,
        card: e.card,
        card_data: e.card_data,
      })
      .eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
    id = existing.id;
  } else {
    if (!e.content.trim() && e.mood === null) return { ok: false, error: "Write something or pick a mood first" };
    const { data, error } = await supabase.from("journal_entries").insert(e).select("id").single();
    if (error)
      return {
        ok: false,
        error: error.message.includes("future") ? "You can't journal the future (yet) " : error.message,
      };
    id = data.id;
  }
  const { data: streak } = await supabase.rpc("get_streak");
  revalidatePath("/journal", "layout");
  revalidatePath("/home");
  return { ok: true, data: { id, streak: streak as StreakInfo, created: !existing } };
}

export async function deleteJournal(entryDate: string): Promise<ActionResult> {
  const date = z.iso.date().parse(entryDate);
  const { supabase } = await authed();
  const { error } = await supabase.from("journal_entries").delete().eq("entry_date", date);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/journal", "layout");
  return { ok: true, data: null };
}
