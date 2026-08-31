import type { WaitUntil } from '../cache/kv';
import { fillRemainingSlots } from '../pool/draftPool';
import { GRID_SIZE, type GridSlot } from '../pool/types';
import type { SupabaseConfig } from '../platform';

// Plain PostgREST calls rather than the @supabase/supabase-js SDK — this is
// a handful of simple operations (insert challenge, join/submit/list
// players, lock the shared grid), not worth a new dependency for. Every
// call here runs server-side only, using the service_role key, so there's
// no RLS to configure — Supabase never sees an unauthenticated/
// browser-originated request for these tables.

export interface ChallengeRow {
	id: string;
	seed: number;
	mode: 1 | 2;
	budget_cap: boolean;
	created_at: string;
	expires_at: string;
	join_deadline: string;
	locked_at: string | null;
	final_grid: GridSlot[] | null;
}

export type PlayerStatus = 'drafting' | 'done';

export interface PlayerRow {
	id: string;
	challenge_id: string;
	player_name: string;
	status: PlayerStatus;
	picks: GridSlot[] | null;
	joined_at: string;
	submitted_at: string | null;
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
		throw new Error(`Failed to create Grid Rivals challenge: ${res.status}`);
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

export async function getPlayers(
	config: SupabaseConfig,
	challengeId: string
): Promise<PlayerRow[]> {
	const res = await restFetch<PlayerRow[]>(
		config,
		`/grid_rivals_players?challenge_id=eq.${encodeURIComponent(challengeId)}&select=*&order=joined_at.asc`,
		{ method: 'GET' }
	);
	if (!res.ok) {
		throw new Error(`Failed to fetch Grid Rivals players: ${res.status}`);
	}
	return res.data ?? [];
}

/** Single-row lookup — used wherever only one player's own current state is
 * needed (draft/reroll/submit persistence), unlike getPlayers() above (the
 * whole lobby, for the poll/lock views). */
export async function getPlayer(
	config: SupabaseConfig,
	challengeId: string,
	playerName: string
): Promise<PlayerRow | null> {
	const res = await restFetch<PlayerRow[]>(
		config,
		`/grid_rivals_players?challenge_id=eq.${encodeURIComponent(challengeId)}&player_name=eq.${encodeURIComponent(playerName)}&select=*`,
		{ method: 'GET' }
	);
	if (!res.ok) {
		throw new Error(`Failed to fetch Grid Rivals player: ${res.status}`);
	}
	return res.data?.[0] ?? null;
}

export type JoinChallengeOutcome =
	| { status: 'ok'; row: PlayerRow }
	| { status: 'duplicate' }
	| { status: 'error'; httpStatus: number };

/**
 * `duplicate` covers the real 1-slot-per-player guard: the DB's
 * `unique (challenge_id, player_name)` constraint makes PostgREST return
 * 409 on a repeat name — this doesn't need to parse the error body.
 */
export async function joinChallenge(
	config: SupabaseConfig,
	params: { challengeId: string; playerName: string }
): Promise<JoinChallengeOutcome> {
	const res = await restFetch<PlayerRow[]>(config, '/grid_rivals_players', {
		method: 'POST',
		headers: { Prefer: 'return=representation' },
		body: JSON.stringify({ challenge_id: params.challengeId, player_name: params.playerName })
	});
	if (res.ok && res.data?.[0]) {
		return { status: 'ok', row: res.data[0] };
	}
	if (res.status === 409) {
		return { status: 'duplicate' };
	}
	return { status: 'error', httpStatus: res.status };
}

/**
 * Persists a player's currently-drafted/rerolled pick(s) as soon as they're
 * drawn — the server's own draftPool()/rerollSlot() output, never anything
 * client-supplied. This is what makes `picks` trustworthy by construction:
 * finishPlayerDraft() below never takes picks from the submit request, it
 * only flips status against whatever was already persisted here.
 */
export async function savePlayerPicks(
	config: SupabaseConfig,
	params: { challengeId: string; playerName: string; picks: GridSlot[] }
): Promise<PlayerRow | null> {
	const res = await restFetch<PlayerRow[]>(
		config,
		`/grid_rivals_players?challenge_id=eq.${encodeURIComponent(params.challengeId)}&player_name=eq.${encodeURIComponent(params.playerName)}`,
		{
			method: 'PATCH',
			headers: { Prefer: 'return=representation' },
			body: JSON.stringify({ picks: params.picks })
		}
	);
	if (!res.ok) {
		throw new Error(`Failed to save Grid Rivals draft progress: ${res.status}`);
	}
	return res.data?.[0] ?? null;
}

/** Marks a joined player's draft as finished. Never takes `picks` as input —
 * see savePlayerPicks() above for why the client can't hand over identity/
 * rating data at this final step. */
export async function finishPlayerDraft(
	config: SupabaseConfig,
	params: { challengeId: string; playerName: string }
): Promise<PlayerRow | null> {
	const res = await restFetch<PlayerRow[]>(
		config,
		`/grid_rivals_players?challenge_id=eq.${encodeURIComponent(params.challengeId)}&player_name=eq.${encodeURIComponent(params.playerName)}`,
		{
			method: 'PATCH',
			headers: { Prefer: 'return=representation' },
			body: JSON.stringify({
				status: 'done',
				submitted_at: new Date().toISOString()
			})
		}
	);
	if (!res.ok) {
		throw new Error(`Failed to submit Grid Rivals draft: ${res.status}`);
	}
	return res.data?.[0] ?? null;
}

export type LockOutcome =
	| { locked: false; players: PlayerRow[] }
	| { locked: true; finalGrid: GridSlot[]; players: PlayerRow[] };

/**
 * Renumbers each done player's own picks into the shared GRID_SIZE-slot grid
 * (in join order), fills whatever's left with real historical pairings via
 * fillRemainingSlots() (same logic solo mode uses for its AI opponents,
 * including never duplicating a team already on the grid), and persists the
 * result — once, atomically, via a conditional update (`locked_at=is.null`)
 * so two players finishing at the same instant can't both "win" the lock and
 * produce two different grids. The loser of that race just re-fetches and
 * returns whatever the winner persisted.
 *
 * Takes the already-fetched `challenge` rather than an id, and returns the
 * `players` it fetches — both callers (the poll route and the submit route)
 * already have or need the challenge row and the player list themselves, so
 * passing/returning them here avoids fetching either twice per request.
 */
export async function tryLockChallenge(
	config: SupabaseConfig,
	kv: KVNamespace,
	challenge: ChallengeRow,
	ctx?: WaitUntil
): Promise<LockOutcome> {
	const players = await getPlayers(config, challenge.id);

	if (challenge.locked_at && challenge.final_grid) {
		return { locked: true, finalGrid: challenge.final_grid, players };
	}

	const allDone = players.length > 0 && players.every((p) => p.status === 'done');
	const deadlinePassed = Date.now() > new Date(challenge.join_deadline).getTime();
	const readyToLock = allDone && (players.length >= 3 || deadlinePassed);
	if (!readyToLock) return { locked: false, players };

	const usedSlots: GridSlot[] = [];
	for (const player of players) {
		for (const pick of player.picks ?? []) {
			usedSlots.push({ ...pick, slotIndex: usedSlots.length, ownerName: player.player_name });
		}
	}
	const fillers = await fillRemainingSlots(kv, usedSlots, GRID_SIZE - usedSlots.length, ctx);
	const finalGrid = [...usedSlots, ...fillers];

	const claim = await restFetch<ChallengeRow[]>(
		config,
		`/grid_rivals_challenges?id=eq.${encodeURIComponent(challenge.id)}&locked_at=is.null`,
		{
			method: 'PATCH',
			headers: { Prefer: 'return=representation' },
			body: JSON.stringify({ locked_at: new Date().toISOString(), final_grid: finalGrid })
		}
	);
	if (claim.ok && claim.data?.[0]?.final_grid) {
		return { locked: true, finalGrid: claim.data[0].final_grid, players };
	}

	// Lost the race to claim the lock — someone else's update won, re-fetch theirs.
	const settled = await getChallenge(config, challenge.id);
	if (settled?.final_grid) return { locked: true, finalGrid: settled.final_grid, players };
	return { locked: false, players };
}
