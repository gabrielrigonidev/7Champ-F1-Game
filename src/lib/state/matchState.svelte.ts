import type { GridSlot } from '$lib/server/pool/types';
import {
	BUDGET_CAP_STARTING_BUDGET,
	MAX_REROLLS,
	STARTING_BUDGET,
	rerollCost
} from '$lib/ratingEngine/rerollCostCurve';
import type { TrackProfile } from '$lib/data/tracks';
import { formatDriverName } from '$lib/format';
import {
	MINI_SEASON_RACE_COUNT,
	applyRacePoints,
	gridPenaltiesFromResult,
	pickMiniSeasonTracks,
	pointsForClassification
} from '$lib/sim/miniSeason';
import { randomSeed } from '$lib/sim/rng';
import { simulateRace } from '$lib/sim/simulateRace';
import type { GridPenalty, RaceResult, SimSlotInput } from '$lib/sim/types';
import {
	bestPlayerEntry,
	buildShareGrid,
	constructorStandings,
	raceQualityEmoji,
	resultMedal,
	standingPosition,
	type CarAssignment,
	type ConstructorStanding
} from '$lib/sim/scoreboard';
import { matchHistoryState, type AlbumPick } from './matchHistoryState.svelte';
import { stickerAlbumState } from './stickerAlbumState.svelte';
import type { StickerPick } from '$lib/album/stickers';

export interface SharedCarRef {
	constructorId: string;
	sourceYear: number;
}

type Mode2RerollComponent = 'driver' | 'engine' | 'chassis';

interface RerollRequestBody {
	mode: 1 | 2;
	slotIndex: number;
	rerollNumber: number;
	budgetRemaining: number;
	sharedCar?: SharedCarRef;
	component?: Mode2RerollComponent;
	fixedDriver?: { driverId: string; sourceYear: number };
	fixedEngine?: SharedCarRef;
	fixedChassis?: SharedCarRef;
}

/** Which reveal card is currently on screen (and therefore reroll-eligible). */
export type RevealTarget =
	{ kind: 'driver'; slotIndex: number } | { kind: 'engine' } | { kind: 'chassis' } | null;

class MatchState {
	mode = $state<1 | 2 | null>(null);
	grid = $state<GridSlot[] | null>(null);
	budgetRemaining = $state(STARTING_BUDGET);
	/** Chosen on the mode-select screen — a meaningfully tighter starting budget. */
	budgetCapEnabled = $state(false);
	rerollsUsed = $state(0);
	lockedIn = $state(false);
	loading = $state(false);
	errorMessage = $state<string | null>(null);

	/** Mystery-reveal step before the full grid is shown (0 = nothing revealed yet). */
	revealStep = $state(0);
	/** True once the player has clicked past the fully-revealed mystery screen. */
	revealScreenDismissed = $state(false);

	// Mini-season (M7): populated once the grid is locked in.
	tracks = $state<TrackProfile[] | null>(null);
	raceIndex = $state(0);
	currentRaceResult = $state<RaceResult | null>(null);
	revealedEventCount = $state(0);
	standings = $state<Record<number, number>>({});
	pendingGridPenalties = $state<GridPenalty[]>([]);
	seasonComplete = $state(false);
	raceHistory = $state<RaceResult[]>([]);
	/** New, previously-uncollected stickers earned by the season that just completed. */
	newStickerCount = $state(0);

	// Grid Rivals — shareable-link challenge, up to 3 players: set only when
	// this match was started via joinChallenge() rather than startDraft().
	challengeId = $state<string | null>(null);
	challengeSeed = $state<number | null>(null);
	challengePlayerName = $state<string | null>(null);

	playerSlots = $derived(this.grid?.filter((s) => s.isPlayerPick) ?? []);
	startingBudgetForMatch = $derived(
		this.budgetCapEnabled ? BUDGET_CAP_STARTING_BUDGET : STARTING_BUDGET
	);
	rerollsRemaining = $derived(MAX_REROLLS - this.rerollsUsed);
	nextRerollCost = $derived(
		this.rerollsUsed < MAX_REROLLS ? rerollCost(this.rerollsUsed + 1) : null
	);
	canReroll = $derived(
		this.rerollsRemaining > 0 &&
			this.nextRerollCost !== null &&
			this.nextRerollCost <= this.budgetRemaining &&
			!this.lockedIn
	);

	// Reveal order: driver(s) one at a time, car last (spec-inspired 7a0-style
	// mystery reveal) — one step per player driver slot, plus the car step(s).
	// Mode 1's shared car is one step (never independently rerollable); Mode
	// 2's "Frankenstein Car" is two steps (engine, then chassis — each its
	// own reroll-eligible card, same as the driver steps).
	carRevealSteps = $derived(this.mode === 2 ? 2 : 1);
	revealSequenceLength = $derived(this.playerSlots.length + this.carRevealSteps);
	revealComplete = $derived(this.revealStep >= this.revealSequenceLength);

	/** Which reveal card is currently on screen (and therefore reroll-eligible), or null. */
	currentRevealTarget: RevealTarget = $derived.by(() => {
		if (this.revealStep <= 0) return null;
		if (this.revealStep <= this.playerSlots.length) {
			const slotIndex = this.playerSlots[this.revealStep - 1]?.slotIndex;
			return slotIndex !== undefined ? { kind: 'driver', slotIndex } : null;
		}
		if (this.mode === 2) {
			const carStep = this.revealStep - this.playerSlots.length;
			if (carStep === 1) return { kind: 'engine' };
			if (carStep === 2) return { kind: 'chassis' };
		}
		// Mode 1's shared-car step: never independently rerollable (a mode-1
		// reroll always keeps the existing shared car).
		return null;
	});

	currentTrack = $derived(this.tracks ? this.tracks[this.raceIndex] : null);
	isLastRace = $derived(this.raceIndex === MINI_SEASON_RACE_COUNT - 1);
	raceEventsFullyRevealed = $derived(
		this.currentRaceResult !== null &&
			this.revealedEventCount >= this.currentRaceResult.events.length
	);
	currentRacePoints = $derived(
		this.currentRaceResult ? pointsForClassification(this.currentRaceResult.classification) : {}
	);

	playerSlotIndices = $derived(this.playerSlots.map((s) => s.slotIndex));

	carAssignments: CarAssignment[] = $derived(
		this.grid?.map((s) => ({
			slotIndex: s.slotIndex,
			constructorId: s.car.constructorId,
			sourceYear: s.car.sourceYear
		})) ?? []
	);

	driverStandingsSorted = $derived(
		Object.entries(this.standings)
			.map(([slotIndex, points]) => ({ slotIndex: Number(slotIndex), points }))
			.sort((a, b) => b.points - a.points)
	);

	constructorStandingsSorted: ConstructorStanding[] = $derived(
		constructorStandings(this.carAssignments, this.standings)
	);

	bestDriverPosition = $derived(
		standingPosition(this.driverStandingsSorted, (e) =>
			this.playerSlotIndices.includes(e.slotIndex)
		)
	);

	bestConstructorPosition = $derived(
		standingPosition(this.constructorStandingsSorted, (e) =>
			e.slotIndices.some((idx) => this.playerSlotIndices.includes(idx))
		)
	);

	shareGrid = $derived.by(() => {
		if (!this.seasonComplete || this.raceHistory.length === 0) return null;
		const emojis = this.raceHistory.map((race) => {
			const entry = bestPlayerEntry(race.classification, this.playerSlotIndices);
			return raceQualityEmoji(entry.finishPosition, entry.dnf);
		});
		const medal = this.bestDriverPosition !== null ? resultMedal(this.bestDriverPosition) : null;
		return buildShareGrid(emojis, medal);
	});

	async startDraft(mode: 1 | 2, budgetCapEnabled = false) {
		this.loading = true;
		this.errorMessage = null;
		try {
			const res = await fetch('/api/draft/pool', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ mode })
			});
			if (!res.ok) throw new Error(`draft pool request failed: ${res.status}`);
			const data = (await res.json()) as { mode: 1 | 2; grid: GridSlot[] };

			this.mode = data.mode;
			this.grid = data.grid;
			this.budgetCapEnabled = budgetCapEnabled;
			this.budgetRemaining = budgetCapEnabled ? BUDGET_CAP_STARTING_BUDGET : STARTING_BUDGET;
			this.rerollsUsed = 0;
			this.lockedIn = false;
			this.revealStep = 0;
			this.revealScreenDismissed = false;
		} catch (err) {
			this.errorMessage = err instanceof Error ? err.message : 'Failed to draw grid';
		} finally {
			this.loading = false;
		}
	}

	/** Like startDraft(), but ties this match to a Grid Rivals challenge —
	 * shares that challenge's track schedule and submits a result on completion. */
	async joinChallenge(
		challengeId: string,
		seed: number,
		playerName: string,
		mode: 1 | 2,
		budgetCapEnabled: boolean
	) {
		await this.startDraft(mode, budgetCapEnabled);
		if (!this.grid) return;
		this.challengeId = challengeId;
		this.challengeSeed = seed;
		this.challengePlayerName = playerName;
	}

	async reroll() {
		if (!this.grid || this.mode === null || !this.canReroll) return;
		const target = this.currentRevealTarget;
		if (!target) return;

		const rerollNumber = this.rerollsUsed + 1;
		const slotIndex = target.kind === 'driver' ? target.slotIndex : 0;

		const body: RerollRequestBody = {
			mode: this.mode,
			slotIndex,
			rerollNumber,
			budgetRemaining: this.budgetRemaining
		};

		if (this.mode === 1) {
			body.sharedCar = {
				constructorId: this.grid[0].car.constructorId,
				sourceYear: this.grid[0].car.sourceYear
			};
		} else {
			const slot = this.grid[0];
			const driverRef = { driverId: slot.driver.driverId, sourceYear: slot.driver.sourceYear };
			const engineRef = slot.car.engine
				? { constructorId: slot.car.engine.constructorId, sourceYear: slot.car.engine.sourceYear }
				: undefined;
			const chassisRef = slot.car.chassis
				? {
						constructorId: slot.car.chassis.constructorId,
						sourceYear: slot.car.chassis.sourceYear
					}
				: undefined;

			body.component = target.kind;
			if (target.kind === 'driver') {
				body.fixedEngine = engineRef;
				body.fixedChassis = chassisRef;
			} else if (target.kind === 'engine') {
				body.fixedDriver = driverRef;
				body.fixedChassis = chassisRef;
			} else {
				body.fixedDriver = driverRef;
				body.fixedEngine = engineRef;
			}
		}

		this.loading = true;
		this.errorMessage = null;
		try {
			const res = await fetch('/api/draft/reroll', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(body?.message ?? `reroll failed: ${res.status}`);
			}
			const data = (await res.json()) as {
				slot: GridSlot;
				cost: number;
				remainingBudget: number;
			};

			const nextGrid = this.grid.slice();
			nextGrid[slotIndex] = data.slot;
			this.grid = nextGrid;
			this.budgetRemaining = data.remainingBudget;
			this.rerollsUsed += 1;
		} catch (err) {
			this.errorMessage = err instanceof Error ? err.message : 'Reroll failed';
		} finally {
			this.loading = false;
		}
	}

	revealNextPick() {
		if (this.revealComplete) return;
		this.revealStep += 1;
	}

	dismissRevealScreen() {
		this.revealScreenDismissed = true;
	}

	lockIn() {
		this.lockedIn = true;
		// A Grid Rivals match shares its track schedule with the other
		// players on the same challenge link; a normal match still gets a
		// fresh random one every time.
		this.tracks = pickMiniSeasonTracks(this.challengeSeed ?? randomSeed());
		this.raceIndex = 0;
		this.standings = {};
		this.pendingGridPenalties = [];
		this.currentRaceResult = null;
		this.revealedEventCount = 0;
		this.seasonComplete = false;
		this.raceHistory = [];
		this.newStickerCount = 0;
	}

	runCurrentRace() {
		// Guards a double-click/double-tap on "Start Race": without this, a
		// second call before re-render replays the race and double-applies
		// points/history for the same raceIndex.
		if (!this.grid || !this.tracks || this.currentRaceResult) return;

		const slots: SimSlotInput[] = this.grid.map((s) => ({
			slotIndex: s.slotIndex,
			finalRating: s.finalRating,
			driverLabel: formatDriverName(s.driver)
		}));
		const track = this.tracks[this.raceIndex];
		const result = simulateRace(slots, track, randomSeed(), this.pendingGridPenalties);

		this.currentRaceResult = result;
		this.revealedEventCount = 0;

		this.standings = applyRacePoints(
			this.standings,
			pointsForClassification(result.classification)
		);
		this.pendingGridPenalties = gridPenaltiesFromResult(result);
		this.raceHistory = [...this.raceHistory, result];
	}

	revealNextEvent() {
		if (!this.currentRaceResult) return;
		if (this.revealedEventCount < this.currentRaceResult.events.length) {
			this.revealedEventCount += 1;
		}
	}

	revealAllEvents() {
		if (!this.currentRaceResult) return;
		this.revealedEventCount = this.currentRaceResult.events.length;
	}

	advanceRace() {
		// Guards a double-click/double-tap on "Finish Season": without this, a
		// second call re-records the completed match into the album/achievement.
		if (this.seasonComplete) return;
		if (this.isLastRace) {
			this.seasonComplete = true;
			this.recordMatchHistoryEntry();
			this.recordStickers();
			if (this.challengeId) {
				this.submitChallengeResult();
			}
			return;
		}
		this.raceIndex += 1;
		this.currentRaceResult = null;
		this.revealedEventCount = 0;
	}

	private recordMatchHistoryEntry() {
		if (this.mode === null) return;
		const picks: AlbumPick[] = this.playerSlots.map((s) => ({
			driverLabel: formatDriverName(s.driver),
			driverNationality: s.driver.nationality,
			driverYear: s.driver.sourceYear,
			carName: s.car.name,
			carYear: s.car.sourceYear,
			isHypothetical: s.isHypothetical,
			isSharedCar: s.isSharedCar
		}));
		matchHistoryState.recordMatch({
			mode: this.mode,
			picks,
			bestDriverPosition: this.bestDriverPosition,
			bestConstructorPosition: this.bestConstructorPosition
		});
	}

	private recordStickers() {
		const picks: StickerPick[] = this.playerSlots.map((s) => ({
			driver: s.driver,
			car: s.car,
			driverRating: s.driverRating,
			carRating: s.carRating,
			isHypothetical: s.isHypothetical,
			isSharedCar: s.isSharedCar,
			driverLabel: formatDriverName(s.driver),
			// Frankenstein Car (Mode 2) slots have no real team behind them.
			hasRealTeam: !s.car.engine
		}));
		// recordMatch() dedups first-collect-wins with no return value — diff
		// the collection size to know how many of this match's picks were new.
		const before = Object.keys(stickerAlbumState.stickers).length;
		stickerAlbumState.recordMatch(picks);
		this.newStickerCount = Object.keys(stickerAlbumState.stickers).length - before;
	}

	// Best-effort: a failure here (e.g. flaky network, or a friend beating
	// them to the 3rd/last slot) shows as an error message but never blocks
	// or undoes the local season-complete screen — the player's own result
	// is already fully recorded locally regardless.
	private async submitChallengeResult() {
		if (!this.challengeId || !this.challengePlayerName || !this.shareGrid) return;
		try {
			const res = await fetch(`/api/rivals/${this.challengeId}/submit`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					playerName: this.challengePlayerName,
					bestDriverPosition: this.bestDriverPosition,
					bestConstructorPosition: this.bestConstructorPosition,
					shareGrid: this.shareGrid
				})
			});
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				this.errorMessage = body?.message ?? `Failed to submit Grid Rivals result: ${res.status}`;
			}
		} catch (err) {
			this.errorMessage =
				err instanceof Error ? err.message : 'Failed to submit Grid Rivals result';
		}
	}
}

export const matchState = new MatchState();
