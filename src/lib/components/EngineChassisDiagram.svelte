<script lang="ts">
	import type { Snippet } from 'svelte';
	import PixelArt from './PixelArt.svelte';
	import {
		GARAGE_CAR_ROWS,
		GARAGE_LOCKED_COLOR,
		GARAGE_PART_COLORS,
		GARAGE_WHEEL_COLOR
	} from '$lib/pixelArt';

	interface Props {
		driverCard: Snippet;
		engineCard: Snippet;
		chassisCard: Snippet;
		driverRevealed: boolean;
		engineRevealed: boolean;
		chassisRevealed: boolean;
		installingPart: 'driver' | 'engine' | 'chassis' | null;
	}
	let {
		driverCard,
		engineCard,
		chassisCard,
		driverRevealed,
		engineRevealed,
		chassisRevealed,
		installingPart
	}: Props = $props();

	// The car is the build's scoreboard: each region stays "unpainted" grey
	// until its part is drafted, then snaps to that part's color — same
	// color used on the part-slot below it, so the link between "this tray"
	// and "that panel on the car" reads at a glance.
	const garagePalette = $derived<Record<string, string>>({
		C: driverRevealed ? GARAGE_PART_COLORS.driver : GARAGE_LOCKED_COLOR,
		E: engineRevealed ? GARAGE_PART_COLORS.engine : GARAGE_LOCKED_COLOR,
		H: chassisRevealed ? GARAGE_PART_COLORS.chassis : GARAGE_LOCKED_COLOR,
		W: GARAGE_WHEEL_COLOR
	});
</script>

<div class="garage card">
	<div class="garage-stripe speed-stripes"></div>

	<div class="car-stage">
		<PixelArt
			rows={GARAGE_CAR_ROWS}
			palette={garagePalette}
			cell={9}
			label="Your Garage Build car, under construction"
		/>
	</div>

	<div class="parts-tray">
		<div
			class="part-slot"
			class:revealed={driverRevealed}
			class:installing={installingPart === 'driver'}
			style:--slot-color={GARAGE_PART_COLORS.driver}
		>
			<span class="part-label">Driver</span>
			{@render driverCard()}
		</div>
		<div
			class="part-slot"
			class:revealed={engineRevealed}
			class:installing={installingPart === 'engine'}
			style:--slot-color={GARAGE_PART_COLORS.engine}
		>
			<span class="part-label">Engine</span>
			{@render engineCard()}
		</div>
		<div
			class="part-slot"
			class:revealed={chassisRevealed}
			class:installing={installingPart === 'chassis'}
			style:--slot-color={GARAGE_PART_COLORS.chassis}
		>
			<span class="part-label">Chassis</span>
			{@render chassisCard()}
		</div>
	</div>
</div>

<style>
	.garage {
		position: relative;
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0;
		overflow: hidden;
	}

	.garage-stripe {
		height: 0.4rem;
		opacity: 0.5;
	}

	.car-stage {
		display: flex;
		justify-content: center;
		padding: 1.75rem 1rem 1.25rem;
	}

	.car-stage :global(rect) {
		transition: fill 0.4s ease;
	}

	.parts-tray {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0 1.25rem 1.25rem;
	}

	.part-slot {
		flex: 1;
		min-width: 9rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.3rem;
		text-align: center;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-top: 3px solid var(--border);
		border-radius: var(--radius);
		padding: 0.9rem 0.6rem 0.75rem;
		min-height: 7.5rem;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}

	.part-label {
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--text-dim);
	}

	.part-slot.revealed {
		border-top-color: var(--slot-color);
	}

	.part-slot.revealed .part-label {
		color: var(--slot-color);
	}

	.part-slot.installing {
		border-color: var(--slot-color);
		animation: installing-pulse 0.7s ease-in-out infinite;
	}

	@keyframes installing-pulse {
		0%,
		100% {
			box-shadow: 0 0 0 1px var(--slot-color);
		}
		50% {
			box-shadow:
				0 0 0 1px var(--slot-color),
				0 0 14px 1px color-mix(in srgb, var(--slot-color) 60%, transparent);
		}
	}
</style>
