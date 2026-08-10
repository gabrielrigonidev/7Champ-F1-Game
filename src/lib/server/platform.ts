import { error } from '@sveltejs/kit';

/** Every API route needs the KV binding to do anything — fail fast and consistently. */
export function requireKv(platform: App.Platform | undefined): KVNamespace {
	const kv = platform?.env.CACHE;
	if (!kv) {
		error(503, 'KV binding unavailable');
	}
	return kv;
}

export interface SupabaseConfig {
	url: string;
	serviceRoleKey: string;
}

/** Grid Rivals needs Supabase to do anything — fails the same way requireKv does
 * (a clear 503) rather than letting local dev without it configured crash. */
export function requireSupabase(platform: App.Platform | undefined): SupabaseConfig {
	const url = platform?.env.SUPABASE_URL;
	const serviceRoleKey = platform?.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!url || !serviceRoleKey) {
		// TEMPORARY diagnostic: lists which env KEY NAMES are visible to the
		// Worker (never values) — revert once the "Supabase not configured"
		// mystery is solved, this shouldn't ship long-term.
		const keys = platform?.env ? Object.keys(platform.env).join(', ') : '(no platform.env at all)';
		error(503, `Supabase not configured — env keys seen: [${keys}]`);
	}
	// A trailing slash on the dashboard-pasted Project URL would otherwise
	// produce a double slash when the REST client appends `/rest/v1/...`,
	// which PostgREST 404s on — strip it so a copy-paste slip doesn't break
	// every request.
	return { url: url.replace(/\/+$/, ''), serviceRoleKey };
}
