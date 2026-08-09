import { describe, expect, it } from 'vitest';
import { simulateRace } from './simulateRace';
import { getTrackById } from '$lib/data/tracks';
import type { SimSlotInput } from './types';

const track = getTrackById('monza')!;

function makeSlots(count = 10): SimSlotInput[] {
	return Array.from({ length: count }, (_, i) => ({
		slotIndex: i,
		finalRating: 100,
		driverLabel: `Driver ${i}`
	}));
}

describe('simulateRace', () => {
	it('is deterministic: same seed + inputs -> identical result', () => {
		const a = simulateRace(makeSlots(), track, 12345);
		const b = simulateRace(makeSlots(), track, 12345);
		expect(a).toEqual(b);
	});

	it('produces a full classification: every slot exactly once, positions 1..N unique', () => {
		const slots = makeSlots();
		const result = simulateRace(slots, track, 999);

		expect(result.classification).toHaveLength(slots.length);
		const slotIndices = result.classification.map((c) => c.slotIndex).sort((a, b) => a - b);
		expect(slotIndices).toEqual(slots.map((s) => s.slotIndex));

		const positions = result.classification.map((c) => c.finishPosition).sort((a, b) => a - b);
		expect(positions).toEqual(Array.from({ length: slots.length }, (_, i) => i + 1));
	});

	it('ranks every DNF after every finisher', () => {
		// Run several seeds to land on at least one with a DNF.
		for (let seed = 0; seed < 100; seed++) {
			const result = simulateRace(makeSlots(), track, seed);
			const dnfPositions = result.classification.filter((c) => c.dnf).map((c) => c.finishPosition);
			const finisherPositions = result.classification
				.filter((c) => !c.dnf)
				.map((c) => c.finishPosition);
			if (dnfPositions.length === 0) continue;

			expect(Math.min(...dnfPositions)).toBeGreaterThan(
				finisherPositions.length === 0 ? 0 : Math.max(...finisherPositions)
			);
			return;
		}
		throw new Error('No DNF occurred across 100 seeds — dnf ranking path never exercised');
	});

	it('a heavy grid penalty makes that slot finish worse on average', () => {
		const seeds = Array.from({ length: 60 }, (_, i) => i);
		let penalizedTotal = 0;
		let unpenalizedTotal = 0;

		for (const seed of seeds) {
			const result = simulateRace(makeSlots(), track, seed, [{ slotIndex: 0, positions: 20 }]);
			penalizedTotal += result.classification.find((c) => c.slotIndex === 0)!.finishPosition;
			unpenalizedTotal += result.classification.find((c) => c.slotIndex === 9)!.finishPosition;
		}

		expect(penalizedTotal / seeds.length).toBeGreaterThan(unpenalizedTotal / seeds.length);
	});
});
