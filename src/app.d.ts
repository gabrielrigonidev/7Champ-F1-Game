// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	// Not declared in wrangler.jsonc's `vars` (see the comment there for why)
	// — added here by hand so requireSupabase() still type-checks against
	// `platform.env.SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`, since
	// `wrangler types` only generates Env members for bindings it can see
	// in that file.
	interface Env {
		SUPABASE_URL: string;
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
