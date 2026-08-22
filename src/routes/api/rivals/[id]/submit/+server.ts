import { error, json } from '@sveltejs/kit';
import { requireKv, requireSupabase } from '$lib/server/platform';
import type { GridSlot } from '$lib/server/pool/types';
import { getChallenge, submitPlayerPicks, tryLockChallenge } from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

const MAX_NAME_LENGTH = 40;

interface SubmitBody {
	playerName: string;
	picks: GridSlot[];
}

function isValidPicks(value: unknown): value is GridSlot[] {
	if (!Array.isArray(value) || value.length < 1 || value.length > 2) return false;
	return value.every((slot) => {
		if (!slot || typeof slot !== 'object') return false;
		const s = slot as Record<string, unknown>;
		return (
			typeof s.slotIndex === 'number' && typeof s.finalRating === 'number' && !!s.driver && !!s.car
		);
	});
}

function isValidBody(value: unknown): value is SubmitBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	if (typeof body.playerName !== 'string' || body.playerName.trim().length === 0) return false;
	return isValidPicks(body.picks);
}

export const POST: RequestHandler = async ({ request, params, platform, locals }) => {
	if (!locals.user) error(401, 'Sign in to submit your Grid Rivals draft');
	const config = requireSupabase(platform);
	const kv = requireKv(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(400, 'body must be { playerName, picks: GridSlot[] }');
	}

	const challenge = await getChallenge(config, params.id);
	if (!challenge) {
		error(404, 'Challenge not found');
	}
	if (new Date(challenge.expires_at).getTime() < Date.now()) {
		error(410, 'This challenge link has expired');
	}

	const playerName = body.playerName.trim().slice(0, MAX_NAME_LENGTH);

	const updated = await submitPlayerPicks(config, {
		challengeId: params.id,
		playerName,
		picks: body.picks
	});
	if (!updated) {
		error(404, `"${playerName}" hasn't joined this challenge`);
	}

	const outcome = await tryLockChallenge(config, kv, params.id, platform?.context);

	return json({
		locked: outcome.locked,
		finalGrid: outcome.locked ? outcome.finalGrid : undefined,
		challengeSeed: challenge.seed
	});
};
