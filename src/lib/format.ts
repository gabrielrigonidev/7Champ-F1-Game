// Small shared display-formatting helpers, duck-typed against minimal shapes
// so both client UI and pure lib/sim code can import them without pulling in
// lib/server's GridSlot type (which is fine for `import type`, but not for a
// runtime function — SvelteKit blocks client bundles from importing runtime
// code out of $lib/server).

// The mode names players see everywhere — not "Mode 1"/"Mode 2", which reads
// as an arbitrary ranking rather than two distinct ways to play.
export const MODE_NAMES: Record<1 | 2, string> = {
	1: 'Skill Duel',
	2: 'Frankenstein Car'
};

export interface NamedDriver {
	givenName: string;
	familyName: string;
	code?: string | null;
}

export function formatDriverName(driver: NamedDriver, withCode = false): string {
	const base = `${driver.givenName} ${driver.familyName}`;
	return withCode && driver.code ? `${base} (${driver.code})` : base;
}

export interface NamedCar {
	name: string;
	sourceYear: number;
}

export function formatCarName(car: NamedCar): string {
	return `${car.name} (${car.sourceYear})`;
}

/** Buckets a 0-100 stat into a display-friendly level. */
export function statLevel(value: number): 'Low' | 'Medium' | 'High' {
	if (value < 34) return 'Low';
	if (value < 67) return 'Medium';
	return 'High';
}

/** Capitalizes an already-bucketed 'low'|'medium'|'high' level for display. */
export function formatLevel(level: 'low' | 'medium' | 'high'): string {
	return level.charAt(0).toUpperCase() + level.slice(1);
}

// Ergast/Jolpica returns nationality as an English demonym (e.g. "British",
// "Dutch"), not an ISO country code — mapped by hand to cover every
// nationality that has ever appeared in F1 history, to ISO 3166-1 alpha-2
// codes for use with the `flag-icons` package (real SVG flags — flag emoji
// don't render as pictures on Windows browsers, only as 2-letter fallback
// text, so an emoji-based approach was reverted in favor of this). Historical/
// defunct demonyms (East German, Rhodesian) map to their closest modern flag
// since there's no flag for a country that no longer exists.
const NATIONALITY_COUNTRY_CODES: Record<string, string> = {
	American: 'us',
	Argentine: 'ar',
	Argentinian: 'ar',
	Australian: 'au',
	Austrian: 'at',
	Belgian: 'be',
	Brazilian: 'br',
	British: 'gb',
	Canadian: 'ca',
	Chilean: 'cl',
	Chinese: 'cn',
	Colombian: 'co',
	Czech: 'cz',
	Danish: 'dk',
	Dutch: 'nl',
	'East German': 'de',
	Ecuadorean: 'ec',
	Finnish: 'fi',
	French: 'fr',
	German: 'de',
	'Hong Kong': 'hk',
	Hungarian: 'hu',
	Indian: 'in',
	Indonesian: 'id',
	Irish: 'ie',
	Italian: 'it',
	Japanese: 'jp',
	Liechtensteiner: 'li',
	Malaysian: 'my',
	Mexican: 'mx',
	Monegasque: 'mc',
	'New Zealander': 'nz',
	Polish: 'pl',
	Portuguese: 'pt',
	Rhodesian: 'zw',
	Russian: 'ru',
	'South African': 'za',
	Spanish: 'es',
	Swedish: 'se',
	Swiss: 'ch',
	Thai: 'th',
	Uruguayan: 'uy',
	Venezuelan: 've',
	Zimbabwean: 'zw'
};

/** ISO 3166-1 alpha-2 code for a `flag-icons` `fi-<code>` class, or null if unmapped. */
export function nationalityCountryCode(nationality: string): string | null {
	return NATIONALITY_COUNTRY_CODES[nationality] ?? null;
}
