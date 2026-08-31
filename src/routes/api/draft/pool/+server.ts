import { error, json } from '@sveltejs/kit';
import { draftPool } from '$lib/server/pool/draftPool';
import { isValidMode } from '$lib/server/pool/types';
import { getPlayer, savePlayerPicks } from '$lib/server/supabase/client';
import { requireKv, requireSupabase } from '$lib/server/platform';
import type { RequestHandler } from './$types';

interface PoolRequestBody {
	mode: 1 | 2;
	budgetCap: boolean;
	/** Grid Rivals only: when present, the drawn player slot(s) are persisted
	 * server-side against this challenge/player instead of only living in
	 * the client's own state — see savePlayerPicks() for why. */
	challengeId?: string;
	playerName?: string;
}

function isValidBody(value: unknown): value is PoolRequestBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	if (!isValidMode(body.mode) || typeof body.budgetCap !== 'boolean') return false;
	const hasChallengeId = typeof body.challengeId === 'string';
	const hasPlayerName = typeof body.playerName === 'string';
	return hasChallengeId === hasPlayerName;
}

export const POST: RequestHandler = async ({ request, platform, locals }) => {
	const kv = requireKv(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(
			400,
			'body must be { mode: 1 | 2, budgetCap: boolean, challengeId?: string, playerName?: string }'
		);
	}

	const grid = await draftPool(kv, body.mode, body.budgetCap, platform?.context);

	if (body.challengeId && body.playerName) {
		if (!locals.user) error(401, 'Sign in to draft for a Grid Rivals challenge');
		const config = requireSupabase(platform);
		const existing = await getPlayer(config, body.challengeId, body.playerName);
		if (!existing) error(404, 'Not joined to this challenge');
		if (existing.status === 'done') error(409, 'Draft already submitted');

		const playerPicks = grid.filter((slot) => slot.isPlayerPick);
		await savePlayerPicks(config, {
			challengeId: body.challengeId,
			playerName: body.playerName,
			picks: playerPicks
		});
	}

	return json({ mode: body.mode, grid });
};
