import { error, json } from '@sveltejs/kit';
import { requireKv, requireSupabase } from '$lib/server/platform';
import { getChallenge, getPlayers, tryLockChallenge } from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, platform, locals }) => {
	if (!locals.user) error(401, 'Sign in to view this Grid Rivals challenge');
	const config = requireSupabase(platform);
	const kv = requireKv(platform);

	const challenge = await getChallenge(config, params.id);
	if (!challenge) {
		error(404, 'Challenge not found');
	}
	if (new Date(challenge.expires_at).getTime() < Date.now()) {
		error(410, 'This challenge link has expired');
	}

	// Opportunistic: covers the case where everyone finished drafting before
	// the join window closed, so nothing else would ever trigger the lock —
	// there's no cron in this project, a poll/visit is what drives it.
	const lockOutcome = await tryLockChallenge(config, kv, params.id, platform?.context);
	const players = await getPlayers(config, params.id);

	return json({
		challenge,
		players: players.map((p) => ({ playerName: p.player_name, status: p.status })),
		locked: lockOutcome.locked,
		finalGrid: lockOutcome.locked ? lockOutcome.finalGrid : undefined
	});
};
