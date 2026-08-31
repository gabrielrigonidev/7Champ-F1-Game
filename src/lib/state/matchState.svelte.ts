import type { GridSlot } from '$lib/server/pool/types';
import {
	BUDGET_CAP_TOTAL_BUDGET,
	MAX_REROLLS,
	STARTING_BUDGET,
	budgetCapRerollCost,
	rerollCost
} from '$lib/ratingEngine/rerollCostCurve';
import { costFromRating } from '$lib/ratingEngine/costFromRating';
import type { TrackProfile } from '$lib/data/tracks';
import { formatDriverName } from '$lib/format';
import {
	MINI_SEASON_RACE_COUNT,
	applyRacePoints,
	gridPenaltiesFromResult,
	pickMiniSeasonTracks,
	pointsForClassification
} from '$lib/sim/miniSeason';
import { randomSeed, seedFromChallenge } from '$lib/sim/rng';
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
import { authState } from './authState.svelte';
import { toastState } from './toastState.svelte';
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
	budgetCap: boolean;
	sharedCar?: SharedCarRef;
	component?: Mode2RerollComponent;
	fixedDriver?: { driverId: string; sourceYear: number };
	fixedEngine?: SharedCarRef;
	fixedChassis?: SharedCarRef;
	/** Budget Cap only: ceiling for the redrawn item (driver, or mode 2's
	 * engine/chassis), so the server never draws something unaffordable. */
	maxCost?: number;
	/** Grid Rivals only: see startDraft()'s challengeContext. */
	challengeId?: string;
	playerName?: string;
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
	/** True after this player's own draft is submitted, while waiting for
	 * the rest of the joined players to finish theirs and the shared grid
	 * to lock. */
	awaitingLock = $state(false);
	challengePlayers = $state<{ playerName: string; status: 'drafting' | 'done' }[]>([]);

	playerSlots = $derived(this.grid?.filter((s) => s.isPlayerPick) ?? []);
	// Budget Cap: a real cost cap covering picks *and* rerolls from one pot,
	// not just a smaller number of the normal-mode reroll-only budget.
	startingBudgetForMatch = $derived(
		this.budgetCapEnabled ? BUDGET_CAP_TOTAL_BUDGET : STARTING_BUDGET
	);
	rerollsRemaining = $derived(MAX_REROLLS - this.rerollsUsed);
	nextRerollCost = $derived(
		this.rerollsUsed < MAX_REROLLS
			? this.budgetCapEnabled
				? budgetCapRerollCost(this.rerollsUsed + 1)
				: rerollCost(this.rerollsUsed + 1)
			: null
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
	// 2's "Garage Build" is two steps (engine, then chassis — each its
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

	/** Grid Rivals only: each joined player's own best result, for the
	 * head-to-head summary on the results screen. Derived from the locked
	 * grid's `ownerName` tags rather than `challengePlayers` — whoever's own
	 * submit happened to trigger the lock never went through the polling
	 * loop that populates that list, so it can be empty for them; every
	 * slot's `ownerName` is always present once the grid is locked. */
	rivalsResults = $derived.by(() => {
		if (!this.grid || !this.challengeId) return [];
		const slotsByOwner: Record<string, number[]> = {};
		for (const slot of this.grid) {
			if (!slot.ownerName) continue;
			(slotsByOwner[slot.ownerName] ??= []).push(slot.slotIndex);
		}
		return Object.entries(slotsByOwner)
			.map(([playerName, slotIndices]) => ({
				playerName,
				isYou: playerName === this.challengePlayerName,
				bestDriverPosition: standingPosition(this.driverStandingsSorted, (e) =>
					slotIndices.includes(e.slotIndex)
				),
				bestConstructorPosition: standingPosition(this.constructorStandingsSorted, (e) =>
					e.slotIndices.some((idx) => slotIndices.includes(idx))
				)
			}))
			.sort((a, b) => (a.bestDriverPosition ?? 99) - (b.bestDriverPosition ?? 99));
	});

	shareGrid = $derived.by(() => {
		if (!this.seasonComplete || this.raceHistory.length === 0) return null;
		const emojis = this.raceHistory.map((race) => {
			const entry = bestPlayerEntry(race.classification, this.playerSlotIndices);
			return raceQualityEmoji(entry.finishPosition, entry.dnf);
		});
		const medal = this.bestDriverPosition !== null ? resultMedal(this.bestDriverPosition) : null;
		return buildShareGrid(emojis, medal);
	});

	/** `challengeContext` (Grid Rivals only): tells the server to persist the
	 * drawn player slot(s) against this challenge/player, so a later submit
	 * can't be forged with picks that were never actually drafted. Passed
	 * explicitly rather than read from `this.challengeId` — joinChallenge()
	 * calls this before those fields are set. */
	async startDraft(
		mode: 1 | 2,
		budgetCapEnabled = false,
		challengeContext?: { challengeId: string; playerName: string }
	) {
		this.loading = true;
		this.errorMessage = null;
		try {
			const res = await fetch('/api/draft/pool', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					mode,
					budgetCap: budgetCapEnabled,
					...(challengeContext && {
						challengeId: challengeContext.challengeId,
						playerName: challengeContext.playerName
					})
				})
			});
			if (!res.ok) throw new Error(`draft pool request failed: ${res.status}`);
			const data = (await res.json()) as { mode: 1 | 2; grid: GridSlot[] };

			this.mode = data.mode;
			this.grid = data.grid;
			this.budgetCapEnabled = budgetCapEnabled;
			this.budgetRemaining = this.computeInitialBudget(data.grid, data.mode, budgetCapEnabled);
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

	/** Budget Cap: player-slot `.cost` already covers driver (+ engine/chassis
	 * in Mode 2), but Mode 1's shared car is priced once and split between
	 * both slots — not counted in either slot's own `.cost` — so it's
	 * subtracted separately here. */
	private computeInitialBudget(grid: GridSlot[], mode: 1 | 2, budgetCapEnabled: boolean): number {
		if (!budgetCapEnabled) return STARTING_BUDGET;
		const playerSlots = grid.filter((s) => s.isPlayerPick);
		const picksCost = playerSlots.reduce((sum, s) => sum + s.cost, 0);
		const sharedCarCost = mode === 1 ? costFromRating(playerSlots[0].carRating) : 0;
		return BUDGET_CAP_TOTAL_BUDGET - picksCost - sharedCarCost;
	}

	/** Like startDraft(), but first claims a slot on a Grid Rivals challenge —
	 * only draws a grid once the server confirms the join (window still
	 * open, challenge not full, name not taken). */
	async joinChallenge(
		challengeId: string,
		seed: number,
		playerName: string,
		mode: 1 | 2,
		budgetCapEnabled: boolean
	) {
		this.loading = true;
		this.errorMessage = null;
		let joinedName: string;
		try {
			const res = await fetch(`/api/rivals/${challengeId}/join`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ playerName })
			});
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(body?.message ?? `Failed to join challenge: ${res.status}`);
			}
			const row = (await res.json()) as { player_name: string };
			joinedName = row.player_name;
		} catch (err) {
			this.errorMessage = err instanceof Error ? err.message : 'Failed to join challenge';
			this.loading = false;
			return;
		}

		await this.startDraft(mode, budgetCapEnabled, { challengeId, playerName: joinedName });
		if (!this.grid) return;
		this.challengeId = challengeId;
		this.challengeSeed = seed;
		this.challengePlayerName = joinedName;
	}

	/** Submits this player's finished draft as their contribution to the
	 * shared grid. Either the grid locks immediately (this was the last
	 * player needed) or awaitingLock goes true while the others finish. */
	async submitChallengeDraft() {
		if (!this.challengeId || !this.challengePlayerName) return;
		this.loading = true;
		this.errorMessage = null;
		try {
			const res = await fetch(`/api/rivals/${this.challengeId}/submit`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				// Picks aren't sent here — the server already has them from
				// startDraft()/reroll() persisting as-drafted (see savePlayerPicks).
				body: JSON.stringify({ playerName: this.challengePlayerName })
			});
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(body?.message ?? `Failed to submit draft: ${res.status}`);
			}
			const data = (await res.json()) as {
				locked: boolean;
				finalGrid?: GridSlot[];
				challengeSeed: number;
			};
			if (data.locked && data.finalGrid) {
				this.hydrateSharedGrid(data.finalGrid, data.challengeSeed);
			} else {
				this.awaitingLock = true;
			}
		} catch (err) {
			this.errorMessage = err instanceof Error ? err.message : 'Failed to submit draft';
		} finally {
			this.loading = false;
		}
	}

	/** Polled from the waiting-room UI while awaitingLock is true. */
	async checkLockStatus() {
		if (!this.challengeId) return;
		const res = await fetch(`/api/rivals/${this.challengeId}`);
		if (!res.ok) return;
		const data = (await res.json()) as {
			challenge: { seed: number };
			players: { playerName: string; status: 'drafting' | 'done' }[];
			locked: boolean;
			finalGrid?: GridSlot[];
		};
		this.challengePlayers = data.players;
		if (data.locked && data.finalGrid) {
			this.hydrateSharedGrid(data.finalGrid, data.challenge.seed);
		}
	}

	/** Replaces the locally-drafted grid with the shared one the server
	 * locked (this player's own picks + everyone else's + AI fillers), then
	 * proceeds through the normal lock-in flow (tracks/standings reset). */
	private hydrateSharedGrid(finalGrid: GridSlot[], challengeSeed: number) {
		this.grid = finalGrid.map((slot) => ({
			...slot,
			isPlayerPick: slot.ownerName === this.challengePlayerName
		}));
		this.challengeSeed = challengeSeed;
		this.awaitingLock = false;
		this.lockIn();
	}

	async reroll() {
		if (!this.grid || this.mode === null || !this.canReroll) return;
		const target = this.currentRevealTarget;
		if (!target) return;

		const rerollNumber = this.rerollsUsed + 1;
		const slotIndex = target.kind === 'driver' ? target.slotIndex : 0;
		const oldSlotCost = this.grid[slotIndex].cost;

		const body: RerollRequestBody = {
			mode: this.mode,
			slotIndex,
			rerollNumber,
			budgetRemaining: this.budgetRemaining,
			budgetCap: this.budgetCapEnabled
		};

		if (this.challengeId && this.challengePlayerName) {
			body.challengeId = this.challengeId;
			body.playerName = this.challengePlayerName;
		}

		if (this.mode === 1) {
			body.sharedCar = {
				constructorId: this.grid[0].car.constructorId,
				sourceYear: this.grid[0].car.sourceYear
			};
			// Ceiling for the redrawn driver: what's left after this reroll's
			// fee, plus the old driver's own cost back (they're being
			// replaced, not added on top of) — the shared car isn't
			// re-drawn by a driver reroll, so it isn't part of this.
			if (this.budgetCapEnabled) {
				const fee = budgetCapRerollCost(rerollNumber);
				body.maxCost = this.budgetRemaining - fee + oldSlotCost;
			}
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
				if (this.budgetCapEnabled) {
					const fee = budgetCapRerollCost(rerollNumber);
					body.maxCost = this.budgetRemaining - fee + costFromRating(slot.driverRating);
				}
			} else if (target.kind === 'engine') {
				body.fixedDriver = driverRef;
				body.fixedChassis = chassisRef;
				// Ceiling for the redrawn engine: what's left after this
				// reroll's fee, plus the old engine's own cost back (it's
				// being replaced, not added on top of).
				if (this.budgetCapEnabled && slot.car.engine) {
					const fee = budgetCapRerollCost(rerollNumber);
					body.maxCost = this.budgetRemaining - fee + costFromRating(slot.car.engine.score);
				}
			} else {
				body.fixedDriver = driverRef;
				body.fixedEngine = engineRef;
				if (this.budgetCapEnabled && slot.car.chassis) {
					const fee = budgetCapRerollCost(rerollNumber);
					body.maxCost = this.budgetRemaining - fee + costFromRating(slot.car.chassis.score);
				}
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
			// Budget Cap: the naive server-side subtraction (fee only) doesn't
			// know what the replaced pick used to cost — the client already
			// holds that, so it does the full pot bookkeeping itself.
			this.budgetRemaining = this.budgetCapEnabled
				? this.budgetRemaining - data.cost + oldSlotCost - data.slot.cost
				: data.remainingBudget;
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
		// Grid Rivals: same challenge+race -> same seed for every player, so
		// everyone who drafted into the shared grid independently recomputes
		// the exact same race. Solo matches keep a fresh random seed.
		const seed =
			this.challengeId && this.challengeSeed !== null
				? seedFromChallenge(this.challengeSeed, this.raceIndex)
				: randomSeed();
		const result = simulateRace(slots, track, seed, this.pendingGridPenalties);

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
			this.recordAchievements();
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
		matchHistoryState.recordMatch(
			{
				mode: this.mode,
				picks,
				bestDriverPosition: this.bestDriverPosition,
				bestConstructorPosition: this.bestConstructorPosition,
				budgetCapEnabled: this.budgetCapEnabled,
				isGridRivals: this.challengeId !== null
			},
			authState.supabase
		);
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
			// Garage Build (Mode 2) slots have no real team behind them.
			hasRealTeam: !s.car.engine
		}));
		// recordMatch() dedups first-collect-wins with no return value — diff
		// the collection size to know how many of this match's picks were new.
		const before = Object.keys(stickerAlbumState.stickers).length;
		stickerAlbumState.recordMatch(picks, authState.supabase);
		this.newStickerCount = Object.keys(stickerAlbumState.stickers).length - before;
	}

	/** Runs after the match history entry and stickers above are both
	 * recorded, so evaluateAchievements() sees the fresh combined state. */
	private recordAchievements() {
		const newlyUnlocked = matchHistoryState.recomputeAchievements(
			stickerAlbumState.stickers,
			authState.supabase
		);
		for (const def of newlyUnlocked) {
			toastState.success(`Achievement unlocked: ${def.name}`);
		}
	}
}

export const matchState = new MatchState();
