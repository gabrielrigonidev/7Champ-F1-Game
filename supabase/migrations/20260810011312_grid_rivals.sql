-- Baseline: captures the Grid Rivals schema that was already applied by
-- hand (via the SQL Editor) to both the prod and test Supabase projects
-- before this migration system existed. `if not exists` makes re-applying
-- this against those already-provisioned databases a safe no-op, while a
-- brand-new database (or a future third environment) gets the real tables.
create table if not exists grid_rivals_challenges (
	id text primary key,
	seed bigint not null,
	mode smallint not null check (mode in (1, 2)),
	budget_cap boolean not null default false,
	created_at timestamptz not null default now(),
	expires_at timestamptz not null default (now() + interval '7 days')
);

create table if not exists grid_rivals_results (
	id uuid primary key default gen_random_uuid(),
	challenge_id text not null references grid_rivals_challenges(id) on delete cascade,
	player_name text not null,
	best_driver_position int,
	best_constructor_position int,
	share_grid text not null,
	submitted_at timestamptz not null default now(),
	unique (challenge_id, player_name)
);

alter table grid_rivals_challenges enable row level security;
alter table grid_rivals_results enable row level security;
