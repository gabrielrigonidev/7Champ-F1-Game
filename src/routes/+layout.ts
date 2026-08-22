import { createBrowserClient, isBrowser } from '@supabase/ssr';
import type { LayoutLoad } from './$types';

// Only the browser needs a live Supabase client (login forms, direct
// RLS-protected reads/writes for account sync) — hooks.server.ts already
// resolved and verified session/user server-side via safeGetSession(), so
// there's nothing for a server-side client to do here that isn't already
// covered by `data.session`/`data.user`.
export const load: LayoutLoad = async ({ data, depends }) => {
	depends('supabase:auth');

	if (!isBrowser() || !data.supabaseUrl || !data.supabaseAnonKey) {
		return { supabase: null, session: data.session, user: data.user };
	}

	// No cookies adapter needed here — createBrowserClient manages
	// document.cookie itself (matching the cookie names hooks.server.ts's
	// createServerClient reads), unlike the server client which needs one.
	const supabase = createBrowserClient(data.supabaseUrl, data.supabaseAnonKey);

	// Re-read the live session instead of trusting `data.session`/`data.user`
	// — those come from the server layout load's cookies as of the last full
	// navigation. `invalidate('supabase:auth')` (fired by +layout.svelte's
	// onAuthStateChange listener after a client-side sign-in/out) only reruns
	// this universal load, not the server one, so without this the header
	// would keep showing the pre-sign-in/out state until a hard refresh.
	const {
		data: { session }
	} = await supabase.auth.getSession();
	// getUser() re-verifies against Supabase rather than trusting the local
	// session's decoded claims, matching hooks.server.ts's safeGetSession.
	const user = session ? ((await supabase.auth.getUser()).data.user ?? null) : null;

	return { supabase, session, user };
};
