import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Runs alongside the existing +page.ts (its fetch to /api/rivals/[id] would
// 401 anyway now that route is gated too) — this redirect fires first, so a
// logged-out visitor never sees that request at all.
export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.user) {
		redirect(303, `/login?redirect=${encodeURIComponent(url.pathname + url.search)}`);
	}
};
