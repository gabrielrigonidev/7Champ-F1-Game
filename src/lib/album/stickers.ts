import { ratingTier, type RatingTier } from '$lib/ratingEngine/ratingTier';
import { comboRarityScore, isRareCombo } from './rarity';

export type StickerKind = 'driver' | 'team';
export type StickerTier = RatingTier;

export interface Sticker {
	kind: StickerKind;
	/** driverId or constructorId — real, stable Jolpica id, independent of the source year. */
	entityId: string;
	label: string;
	decade: number; // e.g. 1990
	tier: StickerTier;
	rareVariant: boolean;
	firstCollectedAt: string; // ISO
}

/** Duck-typed subset of GridSlot — mirrors format.ts's NamedDriver/NamedCar pattern. */
export interface StickerPick {
	driver: { driverId: string; sourceYear: number };
	car: { constructorId: string; name: string; sourceYear: number };
	driverRating: number;
	carRating: number;
	isHypothetical: boolean;
	isSharedCar: boolean;
	driverLabel: string;
	/**
	 * False for Mode 2 "Frankenstein Car" picks (engine + chassis drawn from
	 * independent, possibly unrelated teams) — there's no real, collectible
	 * team behind the build, so no team sticker is awarded for those picks.
	 */
	hasRealTeam: boolean;
}

export function decadeOf(year: number): number {
	return Math.floor(year / 10) * 10;
}

export function stickerKey(kind: StickerKind, entityId: string): string {
	return `${kind}:${entityId}`;
}

/**
 * Builds the candidate sticker(s) earned by one pick — a driver sticker
 * always, plus a team sticker unless `hasRealTeam` is false. Does NOT dedup
 * against an existing collection — that's the state layer's job.
 */
export function buildStickersForPick(pick: StickerPick, now: string): Sticker[] {
	const rare = isRareCombo(
		comboRarityScore([
			{
				isHypothetical: pick.isHypothetical,
				isSharedCar: pick.isSharedCar,
				driverYear: pick.driver.sourceYear,
				carYear: pick.car.sourceYear
			}
		])
	);

	const driverSticker: Sticker = {
		kind: 'driver',
		entityId: pick.driver.driverId,
		label: pick.driverLabel,
		decade: decadeOf(pick.driver.sourceYear),
		tier: ratingTier(pick.driverRating),
		rareVariant: rare,
		firstCollectedAt: now
	};

	if (!pick.hasRealTeam) return [driverSticker];

	const teamSticker: Sticker = {
		kind: 'team',
		entityId: pick.car.constructorId,
		label: pick.car.name,
		decade: decadeOf(pick.car.sourceYear),
		tier: ratingTier(pick.carRating),
		rareVariant: rare,
		firstCollectedAt: now
	};

	return [driverSticker, teamSticker];
}

/** Fixed milestone ladder — deliberately NOT "collected out of N": the
 * sticker universe has no static catalog (drivers/teams come dynamically
 * from the Jolpica API per season), so there's nothing real to divide by.
 * This just gives the player a next target to chase. */
const MILESTONE_THRESHOLDS = [10, 25, 50, 100, 200, 400, 800] as const;
/** Step size once past the last fixed threshold, so the bar stays
 * meaningful indefinitely without pretending to know a real ceiling. */
const MILESTONE_STEP = 400;

export interface MilestoneProgress {
	previousMilestone: number;
	nextMilestone: number;
	/** 0..1 progress from previousMilestone toward nextMilestone. */
	progress: number;
}

export function stickerMilestoneProgress(count: number): MilestoneProgress {
	let previous = 0;
	for (const threshold of MILESTONE_THRESHOLDS) {
		if (count >= threshold) {
			previous = threshold;
			continue;
		}
		return {
			previousMilestone: previous,
			nextMilestone: threshold,
			progress: (count - previous) / (threshold - previous)
		};
	}
	const last = MILESTONE_THRESHOLDS[MILESTONE_THRESHOLDS.length - 1];
	const stepsPast = Math.floor((count - last) / MILESTONE_STEP);
	previous = last + stepsPast * MILESTONE_STEP;
	const next = previous + MILESTONE_STEP;
	return {
		previousMilestone: previous,
		nextMilestone: next,
		progress: (count - previous) / (next - previous)
	};
}
