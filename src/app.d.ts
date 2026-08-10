// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	// SUPABASE_SERVICE_ROLE_KEY is a real secret, deliberately NOT declared
	// in wrangler.jsonc's `vars` (see the comment there) — added here by
	// hand so requireSupabase() still type-checks against
	// `platform.env.SUPABASE_SERVICE_ROLE_KEY`, since `wrangler types` only
	// generates Env members for bindings it can see in that file.
	// SUPABASE_URL doesn't need this — it IS declared in wrangler.jsonc now,
	// so `wrangler types` generates its Env member automatically.
	interface Env {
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
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
	}
}

export {};
