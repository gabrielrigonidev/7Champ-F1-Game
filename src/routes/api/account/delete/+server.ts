import { error, json } from '@sveltejs/kit';
import { requireSupabase } from '$lib/server/platform';
import { deleteAuthUser } from '$lib/server/supabase/deleteAccount';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ platform, locals }) => {
	if (!locals.user) error(401, 'Sign in to delete your account');
	const config = requireSupabase(platform);

	await deleteAuthUser(config, locals.user.id);

	return json({ ok: true });
};
