export interface GridSlotDriver {
	driverId: string;
	code: string | null;
	givenName: string;
	familyName: string;
	nationality: string;
	sourceYear: number;
	/** That driver's real standings in sourceYear — for the Sticker Album's
	 *  detail view, not used by the rating engine (which only needs points/
	 *  wins relative to the field, already baked into driverRating). */
	seasonWins: number;
	seasonPoints: number;
	seasonPosition: number;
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
	/** The constructor's base country. Meaningless ('') for a Mode 2 Garage
	 *  Build synthetic car, which isn't a real team. */
	nationality: string;
	/** That team's real standings in sourceYear — meaningless (left at 0) for
	 *  a Mode 2 Garage Build synthetic car, which isn't a real team. See
	 *  GridSlotDriver.seasonWins for why this exists. */
	seasonWins: number;
	seasonPoints: number;
	seasonPosition: number;
	/**
	 * Mode 2 "Garage Build" only: engine and chassis are drawn from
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

// F1's current real grid size — 2 player picks + AI-filled historical
// fillers for the rest, in both solo modes and Grid Rivals' shared grid.
export const GRID_SIZE = 20;

/**
 * The real constructor(s) a slot's car is attributed to — a single id for
 * every normal slot (player Mode 1/filler), or the engine's and chassis'
 * ids independently for a Mode 2 "Garage Build" build (whose `car.
 * constructorId` is the synthetic 'garage-build:player' identity, not a
 * real team). Used to seed/track "teams already on this grid" so fillers
 * never duplicate a team already present.
 */
export function realConstructorIdsOf(slot: GridSlot): string[] {
	if (slot.car.engine && slot.car.chassis) {
		return [slot.car.engine.constructorId, slot.car.chassis.constructorId];
	}
	return [slot.car.constructorId];
}
