import { error, json } from '@sveltejs/kit';
import { requireSupabase } from '$lib/server/platform';
import { getChallenge, getPlayers, joinChallenge } from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

const MAX_PARTICIPANTS = 3;
const MAX_NAME_LENGTH = 40;

interface JoinBody {
	playerName: string;
}

function isValidBody(value: unknown): value is JoinBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	return typeof body.playerName === 'string' && body.playerName.trim().length > 0;
}

export const POST: RequestHandler = async ({ request, params, platform, locals }) => {
	if (!locals.user) error(401, 'Sign in to join this Grid Rivals challenge');
	const config = requireSupabase(platform);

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

	// Not race-safe against two people claiming the *4th* slot at the same
	// instant — acceptable for a casual 3-friends game; the DB's unique
	// constraint (checked via the `duplicate` outcome below) is the real,
	// always-correct guard against the same name joining twice.
	const existing = await getPlayers(config, params.id);
	const existingRow = existing.find((p) => p.player_name === playerName);
	// A reload of the lobby page re-submitting the same name shouldn't be
	// treated as an error — hand back the player's own row unchanged.
	if (existingRow) return json(existingRow);

	if (Date.now() > new Date(challenge.join_deadline).getTime()) {
		error(409, 'The 5-minute join window for this challenge has closed');
	}
	if (existing.length >= MAX_PARTICIPANTS) {
		error(409, 'This challenge already has 3 players');
	}

	const outcome = await joinChallenge(config, { challengeId: params.id, playerName });

	if (outcome.status === 'duplicate') {
		error(409, `"${playerName}" already joined this challenge`);
	}
	if (outcome.status === 'error') {
		error(502, `Failed to join challenge: ${outcome.httpStatus}`);
	}

	return json(outcome.row);
};
