import type { ErgastConstructorStandingsResponse, ErgastDriverStandingsResponse } from './types';

const BASE_URL = 'https://api.jolpi.ca/ergast/f1';

// No F1 season has ever had more than ~100 classified drivers/constructors,
// so a single page covers every season without pagination handling.
const FULL_SEASON_LIMIT = 100;

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 300;

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

// Jolpica (alpha, shared free tier) rate-limits bursts of concurrent requests,
// not just the documented ~200/hour ceiling — a 429 here is expected under
// load, not exceptional, so it gets a bounded retry instead of failing the
// whole draft pool request.
async function fetchJson<T>(path: string): Promise<T> {
	for (let attempt = 0; ; attempt++) {
		const res = await fetch(`${BASE_URL}${path}`);
		if (res.ok) {
			return res.json() as Promise<T>;
		}
		if (res.status === 429 && attempt < MAX_RETRIES) {
			await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt);
			continue;
		}
		throw new Error(`Jolpica-F1 request failed: ${path} -> ${res.status} ${res.statusText}`);
	}
}

export function getDriverStandings(year: number): Promise<ErgastDriverStandingsResponse> {
	return fetchJson(`/${year}/driverStandings.json?limit=${FULL_SEASON_LIMIT}`);
}

export function getConstructorStandings(year: number): Promise<ErgastConstructorStandingsResponse> {
	return fetchJson(`/${year}/constructorStandings.json?limit=${FULL_SEASON_LIMIT}`);
}
