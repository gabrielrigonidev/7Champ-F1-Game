-- Grid Rivals redesign: from "everyone races their own mini-season, compare
-- self-reported results after" to "everyone drafts into one shared 10-car
-- grid, one mini-season is simulated for all of them." Pre-launch project,
-- no real user data in either database — grid_rivals_results is dropped
-- outright rather than migrated.

alter table grid_rivals_challenges
	add column if not exists join_deadline timestamptz not null default (now() + interval '5 minutes'),
	add column if not exists locked_at timestamptz,
	add column if not exists final_grid jsonb;

drop table if exists grid_rivals_results;

create table if not exists grid_rivals_players (
	id uuid primary key default gen_random_uuid(),
	challenge_id text not null references grid_rivals_challenges(id) on delete cascade,
	player_name text not null,
	status text not null default 'drafting' check (status in ('drafting', 'done')),
	picks jsonb,
	joined_at timestamptz not null default now(),
	submitted_at timestamptz,
	unique (challenge_id, player_name)
);

alter table grid_rivals_players enable row level security;
