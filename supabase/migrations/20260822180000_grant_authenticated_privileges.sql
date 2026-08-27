-- Postgres requires an explicit table-level GRANT to a role before RLS
-- policies even get evaluated — RLS restricts access an already-granted
-- role has, it doesn't grant access by itself. Every migration before this
-- one only ever created RLS policies, never the underlying GRANTs. That
-- happened to work on the test project (older, still covered by Supabase's
-- legacy auto-expose-new-tables default) but failed outright on prod (a
-- newer project, where that default is off) — surfaced first as "permission
-- denied for table profiles", but every RLS-scoped table below has the same
-- gap. Grid Rivals' tables (grid_rivals_challenges/players) are deliberately
-- excluded — those are only ever touched server-side via the service_role
-- key, which bypasses GRANT/RLS entirely.

grant select, insert on public.match_history_entries to authenticated;
grant select, insert, update on public.stickers to authenticated;
grant select, insert, update on public.achievements to authenticated;
grant select, insert on public.unlocked_achievements to authenticated;
grant select, insert, update on public.profiles to authenticated;
