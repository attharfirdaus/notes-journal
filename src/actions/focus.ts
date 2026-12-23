"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authed } from "@/lib/auth";
import { pickFind } from "@/lib/finds";
import type { ActionResult } from "@/lib/types";

const Session = z.object({
  started_at: z.iso.datetime({ offset: true }),
  duration_min: z.int().min(1).max(180),
  item_id: z.uuid().nullable(),
});

export async function saveFocusSession(input: z.infer<typeof Session>): Promise<ActionResult<{ found: string | null }>> {
  const parsed = Session.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { supabase } = await authed();
  const { data: owned } = await supabase.from("focus_sessions").select("found_item").not("found_item", "is", null);
  const found = pickFind(parsed.data.duration_min, new Set((owned ?? []).map((s) => s.found_item as string)));
  const { error } = await supabase
    .from("focus_sessions")
    .insert({ ...parsed.data, completed: true, found_item: found });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/home");
  revalidatePath("/focus");
  return { ok: true, data: { found } };
}
