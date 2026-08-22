import { error, json } from '@sveltejs/kit';
import { MAX_REROLLS, budgetCapRerollCost, rerollCost } from '$lib/ratingEngine/rerollCostCurve';
import { rerollSlot, type Mode2RerollComponent, type SharedCarRef } from '$lib/server/pool/reroll';
import type { CarComponentRef, DriverRef } from '$lib/server/pool/slotBuilders';
import { isValidMode } from '$lib/server/pool/types';
import { requireKv } from '$lib/server/platform';
import type { RequestHandler } from './$types';

interface RerollRequestBody {
	mode: 1 | 2;
	slotIndex: number;
	rerollNumber: number;
	budgetRemaining: number;
	budgetCap: boolean;
	sharedCar?: SharedCarRef;
	component?: Mode2RerollComponent;
	fixedDriver?: DriverRef;
	fixedEngine?: CarComponentRef;
	fixedChassis?: CarComponentRef;
	/** Budget Cap only, component === 'engine' | 'chassis': ceiling for the
	 * redrawn component, computed client-side. */
	maxCost?: number;
}

function isCarComponentRef(value: unknown): value is CarComponentRef {
	if (!value || typeof value !== 'object') return false;
	const ref = value as Record<string, unknown>;
	return typeof ref.constructorId === 'string' && typeof ref.sourceYear === 'number';
}

function isDriverRef(value: unknown): value is DriverRef {
	if (!value || typeof value !== 'object') return false;
	const ref = value as Record<string, unknown>;
	return typeof ref.driverId === 'string' && typeof ref.sourceYear === 'number';
}

function isValidBody(value: unknown): value is RerollRequestBody {
	if (!value || typeof value !== 'object') return false;
	const body = value as Record<string, unknown>;
	if (!isValidMode(body.mode)) return false;
	if (typeof body.slotIndex !== 'number') return false;
	if (typeof body.rerollNumber !== 'number') return false;
	if (typeof body.budgetRemaining !== 'number') return false;
	if (typeof body.budgetCap !== 'boolean') return false;
	if (body.maxCost !== undefined && typeof body.maxCost !== 'number') return false;

	if (body.mode === 1) {
		if (!isCarComponentRef(body.sharedCar)) return false;
		return true;
	}

	// mode 2
	const component = body.component as Mode2RerollComponent | undefined;
	if (component !== 'driver' && component !== 'engine' && component !== 'chassis') return false;
	if (component === 'driver') {
		if (!isCarComponentRef(body.fixedEngine) || !isCarComponentRef(body.fixedChassis)) {
			return false;
		}
	} else if (component === 'engine') {
		if (!isDriverRef(body.fixedDriver) || !isCarComponentRef(body.fixedChassis)) return false;
	} else {
		if (!isDriverRef(body.fixedDriver) || !isCarComponentRef(body.fixedEngine)) return false;
	}
	return true;
}

export const POST: RequestHandler = async ({ request, platform }) => {
	const kv = requireKv(platform);

	const body = await request.json().catch(() => null);
	if (!isValidBody(body)) {
		error(
			400,
			'body must be { mode, slotIndex, rerollNumber, budgetRemaining, budgetCap, sharedCar? } (mode 1) or ' +
				'{ mode, slotIndex, rerollNumber, budgetRemaining, budgetCap, component, fixedDriver?, fixedEngine?, fixedChassis?, maxCost? } (mode 2)'
		);
	}

	const validSlotIndex =
		body.mode === 1 ? body.slotIndex === 0 || body.slotIndex === 1 : body.slotIndex === 0;
	if (!validSlotIndex) {
		error(400, `slotIndex out of range for mode ${body.mode}`);
	}

	if (
		!Number.isInteger(body.rerollNumber) ||
		body.rerollNumber < 1 ||
		body.rerollNumber > MAX_REROLLS
	) {
		error(400, `rerollNumber must be an integer in [1, ${MAX_REROLLS}]`);
	}

	const cost = body.budgetCap
		? budgetCapRerollCost(body.rerollNumber)
		: rerollCost(body.rerollNumber);
	if (cost > body.budgetRemaining) {
		error(402, `reroll costs ${cost}, only ${body.budgetRemaining} remaining`);
	}

	const slot = await rerollSlot(
		kv,
		{
			mode: body.mode,
			slotIndex: body.slotIndex,
			sharedCar: body.sharedCar,
			component: body.component,
			fixedDriver: body.fixedDriver,
			fixedEngine: body.fixedEngine,
			fixedChassis: body.fixedChassis,
			maxCost: body.maxCost
		},
		platform?.context
	);

	return json({ slot, cost, remainingBudget: body.budgetRemaining - cost });
};
