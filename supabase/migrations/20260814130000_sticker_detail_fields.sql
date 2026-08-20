-- Sticker Album detail view: the clickable sticker card now shows the
-- exact season, nationality, rating, and that season's real wins/points/
-- standings position — none of which the original stickers table tracked
-- (it only ever stored what the album grid itself needed to render).
-- Defaulted rather than dropping/recreating so any rows collected before
-- this migration keep existing (they just show 0/blank detail fields until
-- re-collected, which "first collection wins" means may never happen —
-- an acceptable cosmetic gap for pre-migration test data).

alter table stickers
	add column if not exists source_year int not null default 0,
	add column if not exists nationality text not null default '',
	add column if not exists rating int not null default 0,
	add column if not exists season_wins int not null default 0,
	add column if not exists season_points int not null default 0,
	add column if not exists season_position int not null default 0;
