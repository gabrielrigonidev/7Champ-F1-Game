import { createServerClient } from '@supabase/ssr';
import type { Handle } from '@sveltejs/kit';
import { getSupabasePublicConfig } from '$lib/server/platform';

export const handle: Handle = async ({ event, resolve }) => {
	const config = getSupabasePublicConfig(event.platform);

	if (!config) {
		// No Supabase config available (missing env, or platform undefined in
		// a non-Workers context) — degrade to logged-out rather than break
		// every page. Unlike Grid Rivals, Mode 1/2 must keep working
		// regardless of auth being configured.
		event.locals.supabase = null;
		event.locals.safeGetSession = async () => ({ session: null, user: null });
		event.locals.session = null;
		event.locals.user = null;
		return resolve(event);
	}

	event.locals.supabase = createServerClient(config.url, config.anonKey, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookiesToSet) => {
				cookiesToSet.forEach(({ name, value, options }) => {
					event.cookies.set(name, value, { ...options, path: '/' });
				});
			}
		}
	});

	// getUser() re-verifies the session against Supabase itself rather than
	// just trusting the cookie's decoded claims — the only safe check to use
	// for anything authorization-relevant (Grid Rivals' 401 gates).
	event.locals.safeGetSession = async () => {
		const {
			data: { session }
		} = await event.locals.supabase!.auth.getSession();
		if (!session) return { session: null, user: null };

		const {
			data: { user },
			error
		} = await event.locals.supabase!.auth.getUser();
		if (error) return { session: null, user: null };

		return { session, user };
	};

	const { session, user } = await event.locals.safeGetSession();
	event.locals.session = session;
	event.locals.user = user;

	const response = await resolve(event, {
		filterSerializedResponseHeaders: (name) =>
			name === 'content-range' || name === 'x-supabase-api-version'
	});

	// Baseline hardening headers. No CSP yet — Google Ads is going in next and
	// its script/frame/iframe domains need to be enumerated in the policy
	// first, otherwise this would ship broken and get reworked within days.
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

	return response;
};
