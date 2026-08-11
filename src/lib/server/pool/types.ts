export interface GridSlotDriver {
	driverId: string;
	code: string | null;
	givenName: string;
	familyName: string;
	nationality: string;
	sourceYear: number;
}

export interface GridSlotCarComponent {
	constructorId: string;
	name: string;
	sourceYear: number;
	/** Power for the engine, Handling for the chassis — both 0-99 via carRating(). */
	score: number;
}

export interface GridSlotCar {
	constructorId: string;
	name: string;
	sourceYear: number;
	/**
	 * Mode 2 "Frankenstein Car" only: engine and chassis are drawn from
	 * independent (team, year) pairs. When present, `constructorId`/`name`/
	 * `sourceYear` above become a synthetic "Your Team" identity (used for
	 * Constructors' standings grouping and display) rather than a real
	 * constructor — there's no single real team to attribute the build to.
	 */
	engine?: GridSlotCarComponent;
	chassis?: GridSlotCarComponent;
}

export interface GridSlot {
	slotIndex: number;
	isPlayerPick: boolean;
	/** Mode 2 only: driver and car drawn from independent years/teams. */
	isHypothetical: boolean;
	/** Mode 1 only: both player drivers race the same drawn car. */
	isSharedCar: boolean;
	driver: GridSlotDriver;
	car: GridSlotCar;
	driverRating: number;
	carRating: number;
	adaptationFactor: number;
	finalRating: number;
	/** Budget cost to hire this slot. Always 0 for fillers — they aren't bought. */
	cost: number;
	/** Mode 2 only: true when the engine/chassis years are a big gap apart. */
	extremeMismatch: boolean;
	/**
	 * Grid Rivals shared grids only: which joined player this slot belongs
	 * to, undefined for AI-filled slots. Solo matches never set this —
	 * `isPlayerPick` there already means "the local player's own slot."
	 * For a shared grid, `isPlayerPick` is derived client-side per viewer
	 * as `ownerName === <this viewer's own name>`.
	 */
	ownerName?: string;
}

export function isValidMode(value: unknown): value is 1 | 2 {
	return value === 1 || value === 2;
}
