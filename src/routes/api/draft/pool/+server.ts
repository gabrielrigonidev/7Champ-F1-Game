import { error, json } from '@sveltejs/kit';
import { draftPool } from '$lib/server/pool/draftPool';
import { isValidMode } from '$lib/server/pool/types';
import { requireKv } from '$lib/server/platform';
import type { RequestHandler } from './$types';

interface PoolRequestBody {
	mode: 1 | 2;
	budgetCap: boolean;
}

function isValidBody(value: unknown): value is PoolRequestBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	return isValidMode(body.mode) && typeof body.budgetCap === 'boolean';
}

export const POST: RequestHandler = async ({ request, platform }) => {
	const kv = requireKv(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(400, 'body must be { mode: 1 | 2, budgetCap: boolean }');
	}

	const grid = await draftPool(kv, body.mode, body.budgetCap, platform?.context);
	return json({ mode: body.mode, grid });
};
