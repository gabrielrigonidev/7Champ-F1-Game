-- Account data sync (Supabase Auth): per-user mirror of what previously
-- lived only in the browser's localStorage (Match History, Sticker Album,
-- achievements). Unlike Grid Rivals' service-role-only tables, these are
-- read/written directly from the browser using the signed-in user's own
-- session — RLS scoped to auth.uid() = user_id is what makes that safe, not
-- a service-role wrapper. (A separate profiles table — username, country —
-- was added later in *_profiles.sql.)

create table if not exists match_history_entries (
	id uuid primary key,
	user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
	completed_at timestamptz not null,
	mode smallint not null check (mode in (1, 2)),
	picks jsonb not null,
	won boolean not null,
	best_driver_position int,
	best_constructor_position int,
	rarity_score int not null default 0,
	rare boolean not null default false,
	created_at timestamptz not null default now()
);
create index if not exists match_history_entries_user_id_idx on match_history_entries (user_id);
alter table match_history_entries enable row level security;

create policy "select own match history" on match_history_entries
	for select using (auth.uid() = user_id);
create policy "insert own match history" on match_history_entries
	for insert with check (auth.uid() = user_id);
-- No update/delete policy: entries are write-once (recordMatch() never edits
-- a past entry), nothing needs it.

create table if not exists stickers (
	user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
	kind text not null check (kind in ('driver', 'team')),
	entity_id text not null,
	label text not null,
	decade int not null,
	tier text not null,
	rare_variant boolean not null default false,
	first_collected_at timestamptz not null,
	primary key (user_id, kind, entity_id)
);
alter table stickers enable row level security;

create policy "select own stickers" on stickers for select using (auth.uid() = user_id);
create policy "insert own stickers" on stickers for insert with check (auth.uid() = user_id);
-- Update policy needed too: merge-on-login upserts a locally-resolved
-- (earliest-first_collected_at) row, which may hit an existing conflict target.
create policy "update own stickers" on stickers
	for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists achievements (
	user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
	matches_won int not null default 0,
	seven_champ_unlocked boolean not null default false,
	updated_at timestamptz not null default now()
);
alter table achievements enable row level security;

create policy "select own achievements" on achievements for select using (auth.uid() = user_id);
create policy "insert own achievements" on achievements for insert with check (auth.uid() = user_id);
create policy "update own achievements" on achievements
	for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
