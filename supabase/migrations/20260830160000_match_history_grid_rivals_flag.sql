-- History page: flag entries played as a Grid Rivals challenge (vs. solo),
-- so History can show that instead of leaving it indistinguishable from a
-- solo match.
alter table match_history_entries
	add column if not exists is_grid_rivals boolean not null default false;
