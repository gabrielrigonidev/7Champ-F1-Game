import { describe, expect, it } from 'vitest';
import { getSupabasePublicConfig } from './platform';

// Env's SUPABASE_URL/SUPABASE_ANON_KEY are typed as the exact literal values
// committed in wrangler.jsonc (that's how `wrangler types` generates vars) —
// routing through `unknown` is required to hand the function arbitrary test
// strings instead of just those two literals.
function fakePlatform(
	env: Partial<Record<'SUPABASE_URL' | 'SUPABASE_ANON_KEY', string>>
): App.Platform {
	return { env } as unknown as App.Platform;
}

describe('getSupabasePublicConfig', () => {
	it('returns null when platform is undefined', () => {
		expect(getSupabasePublicConfig(undefined)).toBeNull();
	});

	it('returns null when SUPABASE_URL is missing', () => {
		const platform = fakePlatform({ SUPABASE_ANON_KEY: 'anon-key' });
		expect(getSupabasePublicConfig(platform)).toBeNull();
	});

	it('returns null when SUPABASE_ANON_KEY is missing', () => {
		const platform = fakePlatform({ SUPABASE_URL: 'https://x.supabase.co' });
		expect(getSupabasePublicConfig(platform)).toBeNull();
	});

	it('strips a trailing slash from the URL', () => {
		const platform = fakePlatform({
			SUPABASE_URL: 'https://x.supabase.co/',
			SUPABASE_ANON_KEY: 'anon-key'
		});
		expect(getSupabasePublicConfig(platform)).toEqual({
			url: 'https://x.supabase.co',
			anonKey: 'anon-key'
		});
	});

	it('returns the config unchanged when there is no trailing slash', () => {
		const platform = fakePlatform({
			SUPABASE_URL: 'https://x.supabase.co',
			SUPABASE_ANON_KEY: 'anon-key'
		});
		expect(getSupabasePublicConfig(platform)).toEqual({
			url: 'https://x.supabase.co',
			anonKey: 'anon-key'
		});
	});
});
