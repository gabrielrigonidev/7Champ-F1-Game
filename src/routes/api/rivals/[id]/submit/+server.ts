import { error, json } from '@sveltejs/kit';
import { requireKv, requireSupabase } from '$lib/server/platform';
import {
	finishPlayerDraft,
	getChallenge,
	getPlayer,
	tryLockChallenge
} from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

const MAX_NAME_LENGTH = 40;

interface SubmitBody {
	playerName: string;
}

function isValidBody(value: unknown): value is SubmitBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	return typeof body.playerName === 'string' && body.playerName.trim().length > 0;
}

export const POST: RequestHandler = async ({ request, params, platform, locals }) => {
	if (!locals.user) error(401, 'Sign in to submit your Grid Rivals draft');
	const config = requireSupabase(platform);
	const kv = requireKv(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(400, 'body must be { playerName }');
	}

	const challenge = await getChallenge(config, params.id);
	if (!challenge) {
		error(404, 'Challenge not found');
	}
	if (new Date(challenge.expires_at).getTime() < Date.now()) {
		error(410, 'This challenge link has expired');
	}

	const playerName = body.playerName.trim().slice(0, MAX_NAME_LENGTH);

	// Picks are never taken from this request — they're whatever the
	// draft/reroll endpoints already persisted server-side for this player
	// (see savePlayerPicks in $lib/server/supabase/client.ts). This just
	// confirms that a real, complete draft actually happened before locking
	// it in — a tampered request here has nothing to tamper.
	const existing = await getPlayer(config, params.id, playerName);
	if (!existing) {
		error(404, `"${playerName}" hasn't joined this challenge`);
	}
	const expectedPickCount = challenge.mode === 1 ? 2 : 1;
	if (!existing.picks || existing.picks.length !== expectedPickCount) {
		error(409, "Draft isn't complete yet");
	}

	const updated = await finishPlayerDraft(config, { challengeId: params.id, playerName });
	if (!updated) {
		error(404, `"${playerName}" hasn't joined this challenge`);
	}

	const outcome = await tryLockChallenge(config, kv, challenge, platform?.context);

	return json({
		locked: outcome.locked,
		finalGrid: outcome.locked ? outcome.finalGrid : undefined,
		challengeSeed: challenge.seed
	});
};
