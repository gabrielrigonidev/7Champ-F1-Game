import { error, json } from '@sveltejs/kit';
import { requireSupabase } from '$lib/server/platform';
import { getChallenge, listResults } from '$lib/server/supabase/client';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, platform }) => {
	const config = requireSupabase(platform);

	const challenge = await getChallenge(config, params.id);
	if (!challenge) {
		error(404, 'Challenge not found');
	}
	if (new Date(challenge.expires_at).getTime() < Date.now()) {
		error(410, 'This challenge link has expired');
	}

	const results = await listResults(config, params.id);
	return json({ challenge, results });
};
