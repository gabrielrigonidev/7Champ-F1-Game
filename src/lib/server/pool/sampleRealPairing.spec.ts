import { describe, expect, it } from 'vitest';
import {
	DRAFT_POOL_MIN_YEAR,
	draftPoolMaxYear,
	findConstructor,
	randomYear,
	sampleConstructor,
	sampleDriver
} from './sampleRealPairing';
import type { SeasonBundle } from '../jolpica/dto';

const fixtureBundle: SeasonBundle = {
	year: 2000,
	drivers: [
		{
			driverId: 'a',
			code: 'A',
			givenName: 'A',
			familyName: 'Driver',
			nationality: 'X',
			position: 1,
			points: 10,
			wins: 1,
			constructorId: 'team_a',
			constructorName: 'Team A'
		}
	],
	constructors: [
		{ constructorId: 'team_a', name: 'Team A', nationality: 'X', position: 1, points: 10, wins: 1 }
	]
};

describe('draftPoolMaxYear', () => {
	it('is one less than the current UTC year (excludes in-progress season)', () => {
		expect(draftPoolMaxYear()).toBe(new Date().getUTCFullYear() - 1);
	});
});

describe('randomYear', () => {
	it('stays within [DRAFT_POOL_MIN_YEAR, draftPoolMaxYear()]', () => {
		const max = draftPoolMaxYear();
		for (let i = 0; i < 200; i++) {
			const year = randomYear();
			expect(year).toBeGreaterThanOrEqual(DRAFT_POOL_MIN_YEAR);
			expect(year).toBeLessThanOrEqual(max);
		}
	});
});

describe('sampleDriver / sampleConstructor', () => {
	it('return an entry that exists in the bundle', () => {
		expect(sampleDriver(fixtureBundle)).toEqual(fixtureBundle.drivers[0]);
		expect(sampleConstructor(fixtureBundle)).toEqual(fixtureBundle.constructors[0]);
	});
});

describe('findConstructor', () => {
	it('returns the matching constructor', () => {
		expect(findConstructor(fixtureBundle, 'team_a')).toEqual(fixtureBundle.constructors[0]);
	});

	it('throws when the constructor is not in the bundle', () => {
		expect(() => findConstructor(fixtureBundle, 'nonexistent')).toThrow();
	});
});
