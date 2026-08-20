import type { LayoutServerLoad } from './$types';
import { getSupabasePublicConfig } from '$lib/server/platform';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	const config = getSupabasePublicConfig(platform);
	return {
		supabaseUrl: config?.url ?? '',
		supabaseAnonKey: config?.anonKey ?? '',
		session: locals.session,
		user: locals.user
	};
};
