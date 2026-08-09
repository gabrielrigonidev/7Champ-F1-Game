import { dev } from '$app/environment';
import { error, json } from '@sveltejs/kit';
import { getSeasonBundle } from '$lib/server/jolpica/seasonBundle';
import { requireKv } from '$lib/server/platform';
import type { RequestHandler } from './$types';

// Dev-only inspection route for the M1 cache layer — not meant to ship to prod.
export const GET: RequestHandler = async ({ params, platform }) => {
	if (!dev) {
		error(404, 'Not found');
	}

	const kv = requireKv(platform);

	const year = Number(params.year);
	if (!Number.isInteger(year)) {
		error(400, 'year must be an integer');
	}

	const bundle = await getSeasonBundle(kv, year, platform?.context);
	return json(bundle);
};
