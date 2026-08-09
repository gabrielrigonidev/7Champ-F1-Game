import { getConstructorStandings, getDriverStandings } from './client';
import { toSeasonBundle } from './mapper';
import type { SeasonBundle } from './dto';
import { getOrSet, type WaitUntil } from '../cache/kv';
import { jolpicaSeasonKey } from '../cache/keys';

const PAST_SEASON_TTL_SECONDS = 60 * 60 * 24 * 180; // historical seasons barely change
const CURRENT_SEASON_TTL_SECONDS = 60 * 60 * 6; // race weekends update it every few days

function ttlFor(year: number): number {
	const currentYear = new Date().getUTCFullYear();
	return year >= currentYear ? CURRENT_SEASON_TTL_SECONDS : PAST_SEASON_TTL_SECONDS;
}

export function getSeasonBundle(
	kv: KVNamespace,
	year: number,
	ctx?: WaitUntil
): Promise<SeasonBundle> {
	return getOrSet(
		kv,
		jolpicaSeasonKey(year),
		ttlFor(year),
		async () => {
			const [driverStandings, constructorStandings] = await Promise.all([
				getDriverStandings(year),
				getConstructorStandings(year)
			]);
			return toSeasonBundle(year, driverStandings, constructorStandings);
		},
		ctx
	);
}
