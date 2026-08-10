// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	// SUPABASE_SERVICE_ROLE_KEY isn't declared in wrangler.jsonc (it's a
	// secret, set only via the Cloudflare dashboard — see wrangler.jsonc's
	// comment), so `wrangler types` doesn't know about it. Declared here by
	// hand so `platform.env.SUPABASE_SERVICE_ROLE_KEY` type-checks.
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
