import type { TrackProfile } from '$lib/data/tracks';
import { createRng, rngChance, rngInt, rngPick } from './rng';
import { EVENT_TUNING, dnfChance, overtakeChance, rollRain, tireNoiseMagnitude } from './events';
import { pickMessage } from './messages';
import type {
	GridPenalty,
	RaceClassificationEntry,
	RaceEvent,
	RaceResult,
	SimSlotInput
} from './types';

/**
 * Pure, seedable single-race simulation: same (slots, track, seed,
 * gridPenalties) always produces the same RaceResult. Runs entirely
 * client-side — no anti-cheat concern, it's single-player vs simulation.
 *
 * Approach: each slot carries a running "race score" seeded from its Final
 * Rating. Every event phase perturbs scores (noise, boosts, penalties); the
 * final classification is simply scores sorted descending, with DNF'd slots
 * appended in reverse retirement order (later retirement = better finish).
 * This keeps every event trivially composable and the whole function a
 * single deterministic pass over `rng()` calls.
 */
export function simulateRace(
	slots: SimSlotInput[],
	track: TrackProfile,
	seed: number,
	gridPenalties: GridPenalty[] = []
): RaceResult {
	const rng = createRng(seed);
	const events: RaceEvent[] = [];
	const scores = new Map<number, number>(slots.map((s) => [s.slotIndex, s.finalRating]));
	const retiredOrder = new Map<number, number>(); // slotIndex -> retirement sequence

	const label = (slotIndex: number) =>
		slots.find((s) => s.slotIndex === slotIndex)?.driverLabel ?? `#${slotIndex + 1}`;
	const addScore = (slotIndex: number, delta: number) =>
		scores.set(slotIndex, (scores.get(slotIndex) ?? 0) + delta);
	const noise = (magnitude: number) => (rng() - 0.5) * 2 * magnitude;
	const active = () => slots.filter((s) => !retiredOrder.has(s.slotIndex));
	const byScoreDesc = (a: SimSlotInput, b: SimSlotInput) =>
		(scores.get(b.slotIndex) ?? 0) - (scores.get(a.slotIndex) ?? 0);
	const retire = (slotIndex: number) => {
		if (retiredOrder.has(slotIndex)) return;
		retiredOrder.set(slotIndex, retiredOrder.size);
		events.push({
			type: 'dnf',
			slotIndex,
			message: pickMessage(rng, 'dnf', label(slotIndex))
		});
	};

	// --- Grid penalties (carried over from a prior race's DNF, spec §5) ---
	for (const penalty of gridPenalties) {
		addScore(penalty.slotIndex, -penalty.positions * EVENT_TUNING.gridPenaltyScorePerPosition);
	}

	// --- Start ---
	const startingOrder = [...slots].sort(byScoreDesc);
	startingOrder.forEach((slot, rank) => {
		const rankFrac = startingOrder.length > 1 ? 1 - rank / (startingOrder.length - 1) : 1;
		addScore(slot.slotIndex, noise(EVENT_TUNING.startNoise));

		const goodChance =
			EVENT_TUNING.goodStartChanceBase + rankFrac * EVENT_TUNING.goodStartChanceRankBonus;
		const badChance =
			EVENT_TUNING.badStartChanceBase - rankFrac * EVENT_TUNING.badStartChanceRankPenalty;

		if (rngChance(rng, goodChance)) {
			addScore(slot.slotIndex, EVENT_TUNING.startBoost);
			events.push({
				type: 'good_start',
				slotIndex: slot.slotIndex,
				message: pickMessage(rng, 'good_start', label(slot.slotIndex))
			});
		} else if (rngChance(rng, badChance)) {
			addScore(slot.slotIndex, -EVENT_TUNING.startBoost);
			events.push({
				type: 'bad_start',
				slotIndex: slot.slotIndex,
				message: pickMessage(rng, 'bad_start', label(slot.slotIndex))
			});
		}
	});

	if (rngChance(rng, EVENT_TUNING.turn1IncidentChance)) {
		const victim = rngPick(rng, active());
		addScore(victim.slotIndex, -EVENT_TUNING.turn1Penalty);
		events.push({
			type: 'turn1_incident',
			slotIndex: victim.slotIndex,
			message: pickMessage(rng, 'turn1_incident', label(victim.slotIndex))
		});
	}

	// --- Mid-race ---
	// Nobody has retired yet at this point (the DNF pass below is what starts
	// retiring cars), so these four passes iterate `slots` directly instead of
	// re-filtering via active() each time.
	const isRaining = rollRain(rng, track);
	if (isRaining) {
		events.push({ type: 'rain', message: pickMessage(rng, 'rain') });
		for (const s of slots) addScore(s.slotIndex, noise(EVENT_TUNING.rainNoise));
	}

	if (rngChance(rng, EVENT_TUNING.safetyCarChance)) {
		events.push({ type: 'safety_car', message: pickMessage(rng, 'safety_car') });
		for (const s of slots) addScore(s.slotIndex, noise(EVENT_TUNING.safetyCarNoise));
	}

	if (rngChance(rng, EVENT_TUNING.redFlagChance)) {
		events.push({ type: 'red_flag', message: pickMessage(rng, 'red_flag') });
		for (const s of slots) addScore(s.slotIndex, noise(EVENT_TUNING.redFlagNoise));
	}

	const tireNoise = tireNoiseMagnitude(track);
	for (const s of slots) addScore(s.slotIndex, noise(tireNoise));

	const currentDnfChance = dnfChance(track, isRaining);
	for (const s of active()) {
		if (rngChance(rng, currentDnfChance)) retire(s.slotIndex);
	}

	const passOvertakeChance = overtakeChance(track);
	for (let pass = 0; pass < EVENT_TUNING.overtakePasses; pass++) {
		const order = active().sort(byScoreDesc);
		for (let i = 0; i < order.length - 1; i++) {
			const ahead = order[i];
			const behind = order[i + 1];
			const gap = (scores.get(ahead.slotIndex) ?? 0) - (scores.get(behind.slotIndex) ?? 0);
			if (gap < EVENT_TUNING.overtakeGapThreshold && rngChance(rng, passOvertakeChance)) {
				const aheadScore = scores.get(ahead.slotIndex) ?? 0;
				const behindScore = scores.get(behind.slotIndex) ?? 0;
				scores.set(behind.slotIndex, aheadScore + 0.01);
				scores.set(ahead.slotIndex, behindScore - 0.01);
				events.push({
					type: 'overtake',
					slotIndex: behind.slotIndex,
					message: pickMessage(rng, 'overtake', label(behind.slotIndex), label(ahead.slotIndex))
				});
			}
		}
	}

	// --- End ---
	const topThree = active().sort(byScoreDesc).slice(0, 3);
	if (topThree.length >= 2 && rngChance(rng, EVENT_TUNING.finalLapOvertakeChance)) {
		const i = rngInt(rng, topThree.length - 1);
		const leader = topThree[i];
		const chaser = topThree[i + 1];
		const gap = (scores.get(leader.slotIndex) ?? 0) - (scores.get(chaser.slotIndex) ?? 0);
		if (gap < EVENT_TUNING.finalLapGapThreshold) {
			const leaderScore = scores.get(leader.slotIndex) ?? 0;
			const chaserScore = scores.get(chaser.slotIndex) ?? 0;
			scores.set(chaser.slotIndex, leaderScore + 0.01);
			scores.set(leader.slotIndex, chaserScore - 0.01);
			events.push({
				type: 'final_lap_overtake',
				slotIndex: chaser.slotIndex,
				message: pickMessage(
					rng,
					'final_lap_overtake',
					label(chaser.slotIndex),
					label(leader.slotIndex)
				)
			});
		}
	}

	let finishingOrder = active().sort(byScoreDesc);

	if (finishingOrder.length >= 2) {
		const gap =
			(scores.get(finishingOrder[0].slotIndex) ?? 0) -
			(scores.get(finishingOrder[1].slotIndex) ?? 0);
		if (gap < EVENT_TUNING.photoFinishGapThreshold) {
			events.push({
				type: 'photo_finish',
				slotIndex: finishingOrder[0].slotIndex,
				message: pickMessage(
					rng,
					'photo_finish',
					label(finishingOrder[0].slotIndex),
					label(finishingOrder[1].slotIndex)
				)
			});
		}

		if (rngChance(rng, EVENT_TUNING.stewardsDecisionChance)) {
			const [p1, p2] = finishingOrder;
			events.push({
				type: 'stewards_decision',
				slotIndex: p2.slotIndex,
				message: pickMessage(rng, 'stewards_decision', label(p2.slotIndex), label(p1.slotIndex))
			});
			finishingOrder = [p2, p1, ...finishingOrder.slice(2)];
		}
	}

	const dnfBySlotIndex = [...retiredOrder.entries()]
		.sort((a, b) => b[1] - a[1]) // later retirement = better finish
		.map(([slotIndex]) => slotIndex);

	const classification: RaceClassificationEntry[] = [
		...finishingOrder.map((s, i) => ({
			slotIndex: s.slotIndex,
			finishPosition: i + 1,
			dnf: false
		})),
		...dnfBySlotIndex.map((slotIndex, i) => ({
			slotIndex,
			finishPosition: finishingOrder.length + i + 1,
			dnf: true
		}))
	];

	return { events, classification };
}
