import { describe, expect, it } from 'vitest';
import {
	buildStickersForPick,
	decadeOf,
	stickerKey,
	stickerMilestoneProgress,
	type StickerPick
} from './stickers';

function pick(overrides: Partial<StickerPick> = {}): StickerPick {
	return {
		driver: {
			driverId: 'senna',
			sourceYear: 1990,
			nationality: 'Brazilian',
			seasonWins: 6,
			seasonPoints: 78,
			seasonPosition: 2
		},
		car: {
			constructorId: 'mclaren',
			name: 'McLaren',
			sourceYear: 1990,
			nationality: 'British',
			seasonWins: 6,
			seasonPoints: 121,
			seasonPosition: 1
		},
		driverRating: 95,
		carRating: 60,
		isHypothetical: false,
		isSharedCar: false,
		driverLabel: 'Ayrton Senna',
		hasRealTeam: true,
		...overrides
	};
}

describe('decadeOf', () => {
	it('buckets a year into its calendar decade', () => {
		expect(decadeOf(1990)).toBe(1990);
		expect(decadeOf(1995)).toBe(1990);
		expect(decadeOf(1999)).toBe(1990);
		expect(decadeOf(2000)).toBe(2000);
	});
});

describe('stickerKey', () => {
	it('is stable per kind+entity, independent of year', () => {
		expect(stickerKey('driver', 'senna')).toBe(stickerKey('driver', 'senna'));
		expect(stickerKey('driver', 'senna')).not.toBe(stickerKey('team', 'senna'));
	});
});

describe('buildStickersForPick', () => {
	it('builds one driver sticker and one team sticker with their own rating tiers', () => {
		const [driverSticker, teamSticker] = buildStickersForPick(pick(), '2026-01-01T00:00:00.000Z');

		expect(driverSticker).toMatchObject({
			kind: 'driver',
			entityId: 'senna',
			label: 'Ayrton Senna',
			decade: 1990,
			tier: 'elite' // driverRating 95
		});
		expect(teamSticker).toMatchObject({
			kind: 'team',
			entityId: 'mclaren',
			label: 'McLaren',
			decade: 1990,
			tier: 'mid' // carRating 60
		});
	});

	it('is not a rare variant for a real historical pairing', () => {
		const [driverSticker, teamSticker] = buildStickersForPick(
			pick({ isHypothetical: false, isSharedCar: false }),
			'2026-01-01T00:00:00.000Z'
		);
		expect(driverSticker.rareVariant).toBe(false);
		expect(teamSticker.rareVariant).toBe(false);
	});

	it('is a rare variant for a hypothetical pick with a big year gap', () => {
		const [driverSticker, teamSticker] = buildStickersForPick(
			pick({
				isHypothetical: true,
				driver: {
					driverId: 'senna',
					sourceYear: 1990,
					nationality: 'Brazilian',
					seasonWins: 6,
					seasonPoints: 78,
					seasonPosition: 2
				},
				car: {
					constructorId: 'redbull',
					name: 'Red Bull',
					sourceYear: 2023,
					nationality: 'Austrian',
					seasonWins: 21,
					seasonPoints: 860,
					seasonPosition: 1
				}
			}),
			'2026-01-01T00:00:00.000Z'
		);
		expect(driverSticker.rareVariant).toBe(true);
		expect(teamSticker.rareVariant).toBe(true);
	});

	it('is not a rare variant for a hypothetical pick with a small year gap', () => {
		const [driverSticker] = buildStickersForPick(
			pick({
				isHypothetical: true,
				driver: {
					driverId: 'senna',
					sourceYear: 1990,
					nationality: 'Brazilian',
					seasonWins: 6,
					seasonPoints: 78,
					seasonPosition: 2
				},
				car: {
					constructorId: 'mclaren',
					name: 'McLaren',
					sourceYear: 1992,
					nationality: 'British',
					seasonWins: 1,
					seasonPoints: 99,
					seasonPosition: 2
				}
			}),
			'2026-01-01T00:00:00.000Z'
		);
		expect(driverSticker.rareVariant).toBe(false);
	});

	it('only builds a driver sticker for a Garage Build pick (no real team)', () => {
		const stickers = buildStickersForPick(pick({ hasRealTeam: false }), '2026-01-01T00:00:00.000Z');
		expect(stickers).toHaveLength(1);
		expect(stickers[0].kind).toBe('driver');
	});
});

describe('stickerMilestoneProgress', () => {
	it('targets the first milestone from zero', () => {
		expect(stickerMilestoneProgress(0)).toEqual({
			previousMilestone: 0,
			nextMilestone: 10,
			progress: 0
		});
	});

	it('sits exactly on a milestone boundary', () => {
		expect(stickerMilestoneProgress(25)).toMatchObject({
			previousMilestone: 25,
			nextMilestone: 50,
			progress: 0
		});
	});

	it('computes fractional progress toward the next milestone', () => {
		const p = stickerMilestoneProgress(90);
		expect(p).toMatchObject({ previousMilestone: 50, nextMilestone: 100 });
		expect(p.progress).toBeCloseTo(0.8);
	});

	it('keeps climbing by a fixed step past the last fixed threshold', () => {
		expect(stickerMilestoneProgress(1150)).toMatchObject({
			previousMilestone: 800,
			nextMilestone: 1200
		});
		expect(stickerMilestoneProgress(1600)).toEqual({
			previousMilestone: 1600,
			nextMilestone: 2000,
			progress: 0
		});
	});
});
