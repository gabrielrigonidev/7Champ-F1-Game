// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';

declare global {
	// None of these three are declared in wrangler.jsonc's `vars` (it has no
	// `vars` block at all — see that file's comment) — SUPABASE_URL and
	// SUPABASE_ANON_KEY are pushed as Wrangler secrets by the deploy
	// pipeline, SUPABASE_SERVICE_ROLE_KEY only ever via the Cloudflare
	// dashboard. `wrangler types` has nothing to generate for any of them,
	// so all three are declared here by hand.
	interface Env {
		SUPABASE_URL: string;
		SUPABASE_ANON_KEY: string;
		SUPABASE_SERVICE_ROLE_KEY: string;
	}

	namespace App {
		interface Platform {
			env: Env;
			ctx: ExecutionContext;
			caches: CacheStorage;
			cf?: IncomingRequestCfProperties;
		}

		// interface Error {}
		interface Locals {
			supabase: SupabaseClient | null;
			safeGetSession: () => Promise<{ session: Session | null; user: User | null }>;
			session: Session | null;
			user: User | null;
		}
		// interface PageData {}
		// interface PageState {}
	}
}

export {};
