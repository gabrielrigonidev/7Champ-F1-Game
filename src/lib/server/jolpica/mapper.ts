import type { ErgastConstructorStandingsResponse, ErgastDriverStandingsResponse } from './types';
import type { ConstructorSeasonStats, DriverSeasonStats, SeasonBundle } from './dto';

// Unclassified/0-point entries omit "position" entirely (only positionText,
// e.g. "-", is present). They're worse than every classified entry, so they
// fall back to last place rather than becoming NaN (which JSON silently
// turns into null downstream — see 1988 Osella constructorStandings).
function parsePosition(raw: string | undefined, unclassifiedFallback: number): number {
	if (raw === undefined) return unclassifiedFallback;
	const parsed = Number(raw);
	return Number.isFinite(parsed) ? parsed : unclassifiedFallback;
}

export function mapDriverStandings(res: ErgastDriverStandingsResponse): DriverSeasonStats[] {
	const list = res.MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? [];
	return list.map((entry): DriverSeasonStats => {
		// A driver who changed teams mid-season has multiple Constructors entries;
		// v1 keeps it simple and uses the first one (known limitation, revisit if
		// mid-season transfers need their own weighting later).
		const constructor = entry.Constructors[0];
		return {
			driverId: entry.Driver.driverId,
			code: entry.Driver.code ?? null,
			givenName: entry.Driver.givenName,
			familyName: entry.Driver.familyName,
			nationality: entry.Driver.nationality,
			position: parsePosition(entry.position, list.length),
			points: Number(entry.points),
			wins: Number(entry.wins),
			constructorId: constructor.constructorId,
			constructorName: constructor.name
		};
	});
}

export function mapConstructorStandings(
	res: ErgastConstructorStandingsResponse
): ConstructorSeasonStats[] {
	const list = res.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? [];
	return list.map((entry): ConstructorSeasonStats => ({
		constructorId: entry.Constructor.constructorId,
		name: entry.Constructor.name,
		nationality: entry.Constructor.nationality,
		position: parsePosition(entry.position, list.length),
		points: Number(entry.points),
		wins: Number(entry.wins)
	}));
}

export function toSeasonBundle(
	year: number,
	driverStandings: ErgastDriverStandingsResponse,
	constructorStandings: ErgastConstructorStandingsResponse
): SeasonBundle {
	const constructors = mapConstructorStandings(constructorStandings);
	const constructorIds = new Set(constructors.map((c) => c.constructorId));

	// Fringe/non-classified constructors (common in 1950s-60s privateer
	// entries — e.g. Indianapolis 500 entrants counted toward the 1950-1960
	// championship) can appear in driver standings but be absent from
	// constructor standings. Drop those drivers so every driver in the
	// bundle is guaranteed to have a matching constructor.
	const drivers = mapDriverStandings(driverStandings).filter((d) =>
		constructorIds.has(d.constructorId)
	);

	return { year, drivers, constructors };
}
