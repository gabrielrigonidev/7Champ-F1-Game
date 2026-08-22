export type Rng = () => number;

/**
 * mulberry32 — small, fast, deterministic PRNG. Not cryptographic, doesn't
 * need to be: this only drives race-event randomness, and determinism (same
 * seed -> same race) is the actual requirement (daily-challenge fairness,
 * M10; and testability here in M6).
 */
export function createRng(seed: number): Rng {
	let a = seed >>> 0;
	return function rng() {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** For the daily challenge (M10): same date+race -> same seed for every player. */
export function seedFromDate(isoDate: string, raceIndex: number): number {
	const str = `${isoDate}:${raceIndex}`;
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
	}
	return hash >>> 0;
}

/** For casual (non-daily) play: a fresh, non-deterministic seed per race. */
export function randomSeed(): number {
	return Math.floor(Math.random() * 0xffffffff);
}

/**
 * For Grid Rivals: same challenge+race -> same seed for every player, so
 * everyone who drafted into the shared grid independently recomputes the
 * exact same race (no server-authoritative sim run needed).
 */
export function seedFromChallenge(challengeSeed: number, raceIndex: number): number {
	const str = `${challengeSeed}:${raceIndex}`;
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
	}
	return hash >>> 0;
}

export function rngInt(rng: Rng, maxExclusive: number): number {
	return Math.floor(rng() * maxExclusive);
}

export function rngChance(rng: Rng, probability: number): boolean {
	return rng() < probability;
}

export function rngPick<T>(rng: Rng, items: T[]): T {
	return items[rngInt(rng, items.length)];
}
