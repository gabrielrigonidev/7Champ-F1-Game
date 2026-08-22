import { describe, expect, it } from 'vitest';
import { realConstructorIdsOf } from './types';
import type { GridSlot } from './types';

function baseSlot(overrides: Partial<GridSlot> = {}): GridSlot {
	return {
		slotIndex: 0,
		isPlayerPick: false,
		isHypothetical: false,
		isSharedCar: false,
		driver: {
			driverId: 'driver-1',
			code: null,
			givenName: 'Test',
			familyName: 'Driver',
			nationality: 'British',
			sourceYear: 2000,
			seasonWins: 0,
			seasonPoints: 0,
			seasonPosition: 5
		},
		car: {
			constructorId: 'team-a',
			name: 'Team A',
			sourceYear: 2000,
			nationality: 'British',
			seasonWins: 0,
			seasonPoints: 0,
			seasonPosition: 5
		},
		driverRating: 70,
		carRating: 70,
		adaptationFactor: 0,
		finalRating: 70,
		cost: 0,
		extremeMismatch: false,
		...overrides
	};
}

describe('realConstructorIdsOf', () => {
	it('returns the single real constructorId for a normal (Mode 1/filler) slot', () => {
		expect(realConstructorIdsOf(baseSlot())).toEqual(['team-a']);
	});

	it('returns both engine and chassis constructorIds for a Garage Build slot, not the synthetic id', () => {
		const slot = baseSlot({
			car: {
				constructorId: 'garage-build:player',
				name: 'Your Team',
				sourceYear: 2010,
				nationality: '',
				seasonWins: 0,
				seasonPoints: 0,
				seasonPosition: 0,
				engine: { constructorId: 'engine-team', name: 'Engine Team', sourceYear: 1990, score: 80 },
				chassis: {
					constructorId: 'chassis-team',
					name: 'Chassis Team',
					sourceYear: 2010,
					score: 75
				}
			}
		});
		expect(realConstructorIdsOf(slot)).toEqual(['engine-team', 'chassis-team']);
	});
});
