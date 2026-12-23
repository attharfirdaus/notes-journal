-- Journal cards (a playful format per entry) and the things the mascot brings
-- home from focus sessions.
--
-- Run this once in the Supabase SQL Editor. Running it twice is harmless.
-- Run it BEFORE deploying the matching app version: the journal reads these columns.

-- 1. Which card an entry was written on, and the raw answers. `content` still holds
--    a plain-text version, so search, previews and Year in Pixels keep working.
alter table public.journal_entries add column if not exists card text;
alter table public.journal_entries add column if not exists card_data jsonb;

alter table public.journal_entries drop constraint if exists journal_entries_card_check;
alter table public.journal_entries add constraint journal_entries_card_check
  check (card ~ '^[a-z_]{1,32}$');
alter table public.journal_entries drop constraint if exists journal_entries_card_data_check;
alter table public.journal_entries add constraint journal_entries_card_data_check
  check (octet_length(card_data::text) <= 60000);

grant insert (card, card_data) on public.journal_entries to authenticated;
grant update (card, card_data) on public.journal_entries to authenticated;

-- 2. What the mascot found during a finished session. Null: too short, or older than this feature.
alter table public.focus_sessions add column if not exists found_item text;
alter table public.focus_sessions drop constraint if exists focus_sessions_found_item_check;
alter table public.focus_sessions add constraint focus_sessions_found_item_check
  check (found_item ~ '^[a-z_]{1,32}$');
