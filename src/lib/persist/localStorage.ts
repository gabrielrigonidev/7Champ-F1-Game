const NAMESPACE = '7champ';
const VERSION = 'v1';

function storageKey(name: string): string {
	return `${NAMESPACE}:${VERSION}:${name}`;
}

/**
 * No accounts in MVP (spec §4/§6) — album/achievement progress lives only in
 * the browser's localStorage. Guarded for SSR (localStorage doesn't exist on
 * the server) and for quota/private-browsing failures, since persistence is
 * a nice-to-have, not something the core loop depends on.
 */
export function loadJSON<T>(name: string, fallback: T): T {
	if (typeof localStorage === 'undefined') return fallback;
	try {
		const raw = localStorage.getItem(storageKey(name));
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

export function saveJSON<T>(name: string, value: T): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(storageKey(name), JSON.stringify(value));
	} catch {
		// quota exceeded / private browsing — swallow, persistence is best-effort
	}
}
