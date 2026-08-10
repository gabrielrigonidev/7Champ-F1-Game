import type { SupabaseConfig } from '../platform';

// Plain PostgREST calls rather than the @supabase/supabase-js SDK — this is
// 3 simple operations (insert challenge, list results, insert result), not
// worth a new dependency for. Every call here runs server-side only, using
// the service_role key, so there's no RLS to configure — Supabase never
// sees an unauthenticated/browser-originated request for these tables.

export interface ChallengeRow {
	id: string;
	seed: number;
	mode: 1 | 2;
	budget_cap: boolean;
	created_at: string;
	expires_at: string;
}

export interface ResultRow {
	id: string;
	challenge_id: string;
	player_name: string;
	best_driver_position: number | null;
	best_constructor_position: number | null;
	share_grid: string;
	submitted_at: string;
}

interface RestResponse<T> {
	ok: boolean;
	status: number;
	data: T | null;
}

async function restFetch<T>(
	config: SupabaseConfig,
	path: string,
	init: RequestInit & { headers?: Record<string, string> } = {}
): Promise<RestResponse<T>> {
	const res = await fetch(`${config.url}/rest/v1${path}`, {
		...init,
		headers: {
			apikey: config.serviceRoleKey,
			Authorization: `Bearer ${config.serviceRoleKey}`,
			'Content-Type': 'application/json',
			...init.headers
		}
	});
	if (res.status === 204) {
		return { ok: res.ok, status: res.status, data: null };
	}
	const data = (await res.json().catch(() => null)) as T | null;
	return { ok: res.ok, status: res.status, data };
}

export async function createChallenge(
	config: SupabaseConfig,
	params: { id: string; seed: number; mode: 1 | 2; budgetCap: boolean }
): Promise<ChallengeRow> {
	const res = await restFetch<ChallengeRow[]>(config, '/grid_rivals_challenges', {
		method: 'POST',
		headers: { Prefer: 'return=representation' },
		body: JSON.stringify({
			id: params.id,
			seed: params.seed,
			mode: params.mode,
			budget_cap: params.budgetCap
		})
	});
	if (!res.ok || !res.data?.[0]) {
		// TEMPORARY: include the raw PostgREST error body — revert to the
		// shorter message once the current deploy issue is diagnosed.
		throw new Error(
			`Failed to create Grid Rivals challenge: ${res.status} ${JSON.stringify(res.data)}`
		);
	}
	return res.data[0];
}

/** Null when the challenge id doesn't exist — not an error, the route turns this into a 404. */
export async function getChallenge(
	config: SupabaseConfig,
	id: string
): Promise<ChallengeRow | null> {
	const res = await restFetch<ChallengeRow[]>(
		config,
		`/grid_rivals_challenges?id=eq.${encodeURIComponent(id)}&select=*`,
		{ method: 'GET' }
	);
	if (!res.ok) {
		throw new Error(`Failed to fetch Grid Rivals challenge: ${res.status}`);
	}
	return res.data?.[0] ?? null;
}

export async function listResults(
	config: SupabaseConfig,
	challengeId: string
): Promise<ResultRow[]> {
	const res = await restFetch<ResultRow[]>(
		config,
		`/grid_rivals_results?challenge_id=eq.${encodeURIComponent(challengeId)}&select=*&order=submitted_at.asc`,
		{ method: 'GET' }
	);
	if (!res.ok) {
		throw new Error(`Failed to fetch Grid Rivals results: ${res.status}`);
	}
	return res.data ?? [];
}

export interface InsertResultParams {
	challengeId: string;
	playerName: string;
	bestDriverPosition: number | null;
	bestConstructorPosition: number | null;
	shareGrid: string;
}

export type InsertResultOutcome =
	| { status: 'ok'; row: ResultRow }
	| { status: 'duplicate' }
	| { status: 'error'; httpStatus: number };

/**
 * `duplicate` covers the real 1-attempt-per-player guard: the DB's
 * `unique (challenge_id, player_name)` constraint makes PostgREST return
 * 409 on a repeat name — this doesn't need to parse the error body.
 */
export async function insertResult(
	config: SupabaseConfig,
	params: InsertResultParams
): Promise<InsertResultOutcome> {
	const res = await restFetch<ResultRow[]>(config, '/grid_rivals_results', {
		method: 'POST',
		headers: { Prefer: 'return=representation' },
		body: JSON.stringify({
			challenge_id: params.challengeId,
			player_name: params.playerName,
			best_driver_position: params.bestDriverPosition,
			best_constructor_position: params.bestConstructorPosition,
			share_grid: params.shareGrid
		})
	});
	if (res.ok && res.data?.[0]) {
		return { status: 'ok', row: res.data[0] };
	}
	if (res.status === 409) {
		return { status: 'duplicate' };
	}
	return { status: 'error', httpStatus: res.status };
}
