import { error, json } from '@sveltejs/kit';
import { requireSupabase } from '$lib/server/platform';
import { getChallenge, insertResult, listResults } from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

const MAX_PARTICIPANTS = 3;
const MAX_NAME_LENGTH = 40;

interface SubmitBody {
	playerName: string;
	bestDriverPosition: number | null;
	bestConstructorPosition: number | null;
	shareGrid: string;
}

function isValidBody(value: unknown): value is SubmitBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	if (typeof body.playerName !== 'string' || body.playerName.trim().length === 0) return false;
	if (body.bestDriverPosition !== null && typeof body.bestDriverPosition !== 'number') return false;
	if (body.bestConstructorPosition !== null && typeof body.bestConstructorPosition !== 'number') {
		return false;
	}
	return typeof body.shareGrid === 'string';
}

export const POST: RequestHandler = async ({ request, params, platform }) => {
	const config = requireSupabase(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(
			400,
			'body must be { playerName, bestDriverPosition, bestConstructorPosition, shareGrid }'
		);
	}

	const challenge = await getChallenge(config, params.id);
	if (!challenge) {
		error(404, 'Challenge not found');
	}
	if (new Date(challenge.expires_at).getTime() < Date.now()) {
		error(410, 'This challenge link has expired');
	}

	const playerName = body.playerName.trim().slice(0, MAX_NAME_LENGTH);

	// Not race-safe against two people submitting the *4th* slot at the same
	// instant — acceptable for a casual 3-friends game; the DB's unique
	// constraint (checked via the `duplicate` outcome below) is the real,
	// always-correct guard against the same name submitting twice.
	const existing = await listResults(config, params.id);
	const alreadyIn = existing.some((r) => r.player_name === playerName);
	if (!alreadyIn && existing.length >= MAX_PARTICIPANTS) {
		error(409, 'This challenge already has 3 players');
	}

	const outcome = await insertResult(config, {
		challengeId: params.id,
		playerName,
		bestDriverPosition: body.bestDriverPosition,
		bestConstructorPosition: body.bestConstructorPosition,
		shareGrid: body.shareGrid
	});

	if (outcome.status === 'duplicate') {
		error(409, `"${playerName}" already submitted a result for this challenge`);
	}
	if (outcome.status === 'error') {
		error(502, `Failed to save result: ${outcome.httpStatus}`);
	}

	return json(outcome.row);
};
