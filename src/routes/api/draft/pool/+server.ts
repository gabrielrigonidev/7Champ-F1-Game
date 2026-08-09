import { error, json } from '@sveltejs/kit';
import { draftPool } from '$lib/server/pool/draftPool';
import { isValidMode } from '$lib/server/pool/types';
import { requireKv } from '$lib/server/platform';
import type { RequestHandler } from './$types';

interface PoolRequestBody {
	mode: 1 | 2;
}

export const POST: RequestHandler = async ({ request, platform }) => {
	const kv = requireKv(platform);

	const body = (await request.json().catch(() => null)) as PoolRequestBody | null;
	if (!body || !isValidMode(body.mode)) {
		error(400, 'body must be { mode: 1 | 2 }');
	}

	const grid = await draftPool(kv, body.mode, platform?.context);
	return json({ mode: body.mode, grid });
};
