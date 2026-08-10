import { error, json } from '@sveltejs/kit';
import { requireSupabase } from '$lib/server/platform';
import { createChallenge } from '$lib/server/supabase/client';
import { randomSeed } from '$lib/sim/rng';
import { isValidMode } from '$lib/server/pool/types';
import type { RequestHandler } from './$types';

interface CreateRivalsBody {
	mode: 1 | 2;
	budgetCap: boolean;
}

function isValidBody(value: unknown): value is CreateRivalsBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	return isValidMode(body.mode) && typeof body.budgetCap === 'boolean';
}

// Short, URL-safe, no new dependency — crypto.randomUUID() is already
// available in the Workers runtime this app deploys to.
function generateChallengeId(): string {
	return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
}

export const POST: RequestHandler = async ({ request, platform }) => {
	const config = requireSupabase(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(400, 'body must be { mode: 1 | 2, budgetCap: boolean }');
	}

	// Only the track schedule is shared across players (spec decision) — the
	// seed drives pickMiniSeasonTracks() the same way it already does for a
	// normal match, just fixed per-challenge instead of per-lockIn.
	try {
		const challenge = await createChallenge(config, {
			id: generateChallengeId(),
			seed: randomSeed(),
			mode: body.mode,
			budgetCap: body.budgetCap
		});
		return json(challenge);
	} catch (err) {
		// TEMPORARY diagnostic — surfaces the real upstream failure instead of
		// SvelteKit's generic "Internal Error". Revert once resolved.
		error(502, err instanceof Error ? err.message : 'Unknown error creating challenge');
	}
};
