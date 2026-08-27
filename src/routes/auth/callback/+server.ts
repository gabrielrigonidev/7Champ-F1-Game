import { redirect } from '@sveltejs/kit';
import type { EmailOtpType } from '@supabase/supabase-js';
import type { RequestHandler } from './$types';

// Single handler for both auth flows Supabase sends back here: the OAuth
// PKCE `code` (unused for now — Google sign-in is removed from /login
// pending a future update, but this branch is left ready for it) and the
// email `token_hash`+`type` link (signup confirmation, password recovery)
// — see /login and /auth/reset-password for what sends the user here.
export const GET: RequestHandler = async ({ url, locals }) => {
	const code = url.searchParams.get('code');
	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type') as EmailOtpType | null;
	// Same-origin-only guard as /login's redirectTo — this value round-trips
	// through Supabase's redirect, so treat it as untrusted input too.
	const rawNext = url.searchParams.get('next');
	const next = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';

	if (locals.supabase) {
		if (code) {
			const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
			if (!error) redirect(303, next);
		} else if (tokenHash && type) {
			const { error } = await locals.supabase.auth.verifyOtp({ type, token_hash: tokenHash });
			if (!error) redirect(303, type === 'recovery' ? '/auth/reset-password' : next);
		}
	}

	redirect(303, '/login?error=auth_failed');
};
