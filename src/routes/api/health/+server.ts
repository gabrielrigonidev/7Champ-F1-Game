import { json } from '@sveltejs/kit';
import { requireKv } from '$lib/server/platform';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform }) => {
	const kv = requireKv(platform);

	const key = 'health:ping';
	const previousPing = await kv.get(key);
	const currentPing = new Date().toISOString();
	await kv.put(key, currentPing);

	return json({ ok: true, kv: 'ok', previousPing, currentPing });
};
