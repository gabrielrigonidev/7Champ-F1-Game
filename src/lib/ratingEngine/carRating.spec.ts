import { describe, expect, it } from 'vitest';
import { carRating } from './carRating';
import type { ConstructorSeasonStats } from '$lib/server/jolpica/dto';

function makeConstructor(overrides: Partial<ConstructorSeasonStats>): ConstructorSeasonStats {
	return {
		constructorId: 'team_a',
		name: 'Team A',
		nationality: 'Testland',
		position: 1,
		points: 400,
		wins: 10,
		...overrides
	};
}

describe('carRating', () => {
	it('rates the championship-winning car near the top', () => {
		const champion = makeConstructor({ position: 1, points: 800, wins: 20 });
		const backmarker = makeConstructor({
			constructorId: 'team_z',
			position: 10,
			points: 5,
			wins: 0
		});

		const rating = carRating({ constructor: champion, seasonConstructors: [champion, backmarker] });

		expect(rating).toBeGreaterThan(80);
	});

	it('rates a backmarker car near the bottom', () => {
		const champion = makeConstructor({ position: 1, points: 800, wins: 20 });
		const backmarker = makeConstructor({
			constructorId: 'team_z',
			position: 10,
			points: 5,
			wins: 0
		});

		const rating = carRating({
			constructor: backmarker,
			seasonConstructors: [champion, backmarker]
		});

		expect(rating).toBeLessThan(30);
	});

	it('stays within the [1, 99] bounds', () => {
		const only = makeConstructor({ points: 0, position: 1, wins: 0 });
		const rating = carRating({ constructor: only, seasonConstructors: [only] });

		expect(rating).toBeGreaterThanOrEqual(1);
		expect(rating).toBeLessThanOrEqual(99);
	});
});
