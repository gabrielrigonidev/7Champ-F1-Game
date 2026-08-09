export type RaceEventType =
	| 'good_start'
	| 'bad_start'
	| 'turn1_incident'
	| 'rain'
	| 'safety_car'
	| 'red_flag'
	| 'dnf'
	| 'overtake'
	| 'final_lap_overtake'
	| 'stewards_decision'
	| 'photo_finish';

export interface RaceEvent {
	type: RaceEventType;
	message: string;
	/** Primary driver involved, when applicable (e.g. not for track-wide events like rain). */
	slotIndex?: number;
}

/**
 * What each event type means for the driver in `event.slotIndex` — used by
 * the UI to animate an event box differently when it's about one of the
 * player's own drivers. Track-wide events (no single affected driver) are
 * 'neutral'.
 */
export const EVENT_POLARITY: Record<RaceEventType, 'good' | 'bad' | 'neutral'> = {
	good_start: 'good',
	bad_start: 'bad',
	turn1_incident: 'bad',
	rain: 'neutral',
	safety_car: 'neutral',
	red_flag: 'neutral',
	dnf: 'bad',
	overtake: 'good',
	final_lap_overtake: 'good',
	stewards_decision: 'good',
	photo_finish: 'good'
};

export interface RaceClassificationEntry {
	slotIndex: number;
	/** 1-indexed. DNFs are ranked after every finisher, later retirements ranked above earlier ones. */
	finishPosition: number;
	dnf: boolean;
}

export interface RaceResult {
	events: RaceEvent[];
	classification: RaceClassificationEntry[];
}

/**
 * Deliberately decoupled from lib/server/pool's GridSlot — the sim only
 * needs a performance number and a label for narrative text, not cost/mode
 * metadata. Keeps lib/sim independent and importable client-side.
 */
export interface SimSlotInput {
	slotIndex: number;
	finalRating: number;
	driverLabel: string;
}

/** A grid-position penalty carried over from a previous race's DNF (spec §5). */
export interface GridPenalty {
	slotIndex: number;
	positions: number;
}
