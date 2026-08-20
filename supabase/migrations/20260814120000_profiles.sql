-- Editable player profile (username + country). The account-sync migration
-- above skipped this on the assumption that auth.users' own user_metadata
-- (name from Google OAuth) was enough — but email/password sign-ups have no
-- such metadata, and the player wants an explicit, editable identity, so
-- this adds a small profiles table alongside it.

create table if not exists profiles (
	user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
	username text not null,
	country text not null,
	updated_at timestamptz not null default now()
);
alter table profiles enable row level security;

create policy "select own profile" on profiles for select using (auth.uid() = user_id);
create policy "insert own profile" on profiles for insert with check (auth.uid() = user_id);
create policy "update own profile" on profiles
	for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
