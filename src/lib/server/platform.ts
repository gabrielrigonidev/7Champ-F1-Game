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
		error(503, 'Supabase not configured');
	}
	// A trailing slash on the dashboard-pasted Project URL would otherwise
	// produce a double slash when the REST client appends `/rest/v1/...`,
	// which PostgREST 404s on — strip it so a copy-paste slip doesn't break
	// every request.
	return { url: url.replace(/\/+$/, ''), serviceRoleKey };
}

export interface SupabasePublicConfig {
	url: string;
	anonKey: string;
}

/** Non-throwing counterpart to requireSupabase(): unlike Grid Rivals (which
 * needs Supabase to function at all), auth must never break Mode 1/2 just
 * because auth config is missing — degrade to "no session available"
 * (locals.user stays null) instead of a site-wide 503. */
export function getSupabasePublicConfig(
	platform: App.Platform | undefined
): SupabasePublicConfig | null {
	const url = platform?.env.SUPABASE_URL;
	const anonKey = platform?.env.SUPABASE_ANON_KEY;
	if (!url || !anonKey) return null;
	return { url: url.replace(/\/+$/, ''), anonKey };
}
