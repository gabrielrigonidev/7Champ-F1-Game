-- Real achievement catalog (see $lib/album/achievements.ts) replacing the
-- old single hardcoded "seven champ" flag. Additive only — the existing
-- `achievements` table's matches_won keeps being written as-is, and
-- seven_champ_unlocked is kept in sync for backward compatibility but is no
-- longer the source of truth (unlocked_achievements is).

alter table match_history_entries
	add column if not exists budget_cap_enabled boolean not null default false;

create table if not exists unlocked_achievements (
	user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
	achievement_id text not null,
	unlocked_at timestamptz not null,
	primary key (user_id, achievement_id)
);
alter table unlocked_achievements enable row level security;

create policy "select own achievements" on unlocked_achievements
	for select using (auth.uid() = user_id);
create policy "insert own achievements" on unlocked_achievements
	for insert with check (auth.uid() = user_id);
-- Write-once (first unlock wins, same as stickers) — no update policy needed.
