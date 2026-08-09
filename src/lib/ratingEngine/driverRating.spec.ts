import { describe, expect, it } from 'vitest';
import { driverRating } from './driverRating';
import type { DriverSeasonStats } from '$lib/server/jolpica/dto';

function makeDriver(overrides: Partial<DriverSeasonStats>): DriverSeasonStats {
	return {
		driverId: 'driver_a',
		code: 'DRA',
		givenName: 'A',
		familyName: 'Driver',
		nationality: 'Testland',
		position: 1,
		points: 100,
		wins: 5,
		constructorId: 'team_a',
		constructorName: 'Team A',
		...overrides
	};
}

describe('driverRating', () => {
	it('gives the season-dominant driver a near-max rating', () => {
		const champion = makeDriver({ driverId: 'champion', position: 1, points: 500, wins: 15 });
		const backmarker = makeDriver({
			driverId: 'backmarker',
			position: 10,
			points: 2,
			wins: 0,
			constructorId: 'team_z'
		});

		const rating = driverRating({ driver: champion, seasonDrivers: [champion, backmarker] });

		expect(rating).toBeGreaterThan(80);
	});

	it('gives a back-of-grid driver with no wins a low rating', () => {
		const champion = makeDriver({ driverId: 'champion', position: 1, points: 500, wins: 15 });
		const backmarker = makeDriver({
			driverId: 'backmarker',
			position: 10,
			points: 2,
			wins: 0,
			constructorId: 'team_z'
		});

		const rating = driverRating({ driver: backmarker, seasonDrivers: [champion, backmarker] });

		expect(rating).toBeLessThan(30);
	});

	it('rewards beating your teammate in the same car', () => {
		const leader = makeDriver({
			driverId: 'leader',
			position: 3,
			points: 200,
			constructorId: 'shared'
		});
		const teammate = makeDriver({
			driverId: 'teammate',
			position: 8,
			points: 60,
			constructorId: 'shared'
		});
		const seasonDrivers = [leader, teammate];

		const leaderRating = driverRating({ driver: leader, seasonDrivers });
		const teammateRating = driverRating({ driver: teammate, seasonDrivers });

		expect(leaderRating).toBeGreaterThan(teammateRating);
	});

	it('stays within the [1, 99] bounds', () => {
		const only = makeDriver({ points: 0, position: 1, wins: 0 });
		const rating = driverRating({ driver: only, seasonDrivers: [only] });

		expect(rating).toBeGreaterThanOrEqual(1);
		expect(rating).toBeLessThanOrEqual(99);
	});
});
