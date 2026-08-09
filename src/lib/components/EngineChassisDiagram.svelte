<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		driverCard: Snippet;
		engineCard: Snippet;
		chassisCard: Snippet;
	}
	let { driverCard, engineCard, chassisCard }: Props = $props();

	// Side-profile F1 car (facing right — nose/front wing on the right, rear
	// wing on the left, same convention as pixelArt.ts's CAR_ROWS), traced
	// from a real F1 car photo reference: long low sidepod, halo/cockpit hump,
	// exposed open wheels, swept rear wing on a strut. Dotted/unfilled per
	// the player's request — a blueprint-style line drawing rather than the
	// game's usual solid pixel-art icons, so the 3 mystery cards read as
	// sitting "inside" the car at their real spot.
	// Kept as separate simple elements (body, wings, wheels) rather than one
	// complex closed path — every attempt to fold the rear wing into the
	// body outline itself produced a stray "spike" instead of reading as a
	// wing.
	const BODY_PATH =
		'M20,55 C20,48 25,44 35,42 C60,40 90,40 110,38 ' +
		'C120,36 128,26 138,22 C145,20 152,22 158,27 ' +
		'C168,33 178,42 185,50 C188,53 188,56 185,58 ' +
		'L170,62 C150,66 100,68 60,67 C40,66 25,63 20,55 Z';

	const REAR_WING_PATH = 'M22,44 L14,22 M6,17 L21,21';
	const FRONT_WING_PATH = 'M160,64 L185,60';

	const ANCHORS = {
		driver: { left: '73%', top: '18%' },
		engine: { left: '40%', top: '38%' },
		chassis: { left: '48%', top: '78%' }
	};
</script>

<div class="car-diagram">
	<svg class="car-outline" viewBox="0 0 200 90" role="img" aria-label="Frankenstein Car layout">
		<path
			d={BODY_PATH}
			fill="none"
			stroke="var(--border)"
			stroke-width="1.6"
			stroke-dasharray="2.5 3"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<path
			d={REAR_WING_PATH}
			fill="none"
			stroke="var(--border)"
			stroke-width="1.6"
			stroke-dasharray="2.5 3"
			stroke-linecap="round"
		/>
		<path
			d={FRONT_WING_PATH}
			fill="none"
			stroke="var(--border)"
			stroke-width="1.6"
			stroke-dasharray="2.5 3"
			stroke-linecap="round"
		/>
		<circle
			cx="176"
			cy="57"
			r="12.5"
			fill="none"
			stroke="var(--border)"
			stroke-width="1.6"
			stroke-dasharray="2.5 3"
		/>
		<circle
			cx="26"
			cy="57"
			r="12.5"
			fill="none"
			stroke="var(--border)"
			stroke-width="1.6"
			stroke-dasharray="2.5 3"
		/>
	</svg>
	<div class="anchor" style:left={ANCHORS.driver.left} style:top={ANCHORS.driver.top}>
		{@render driverCard()}
	</div>
	<div class="anchor" style:left={ANCHORS.engine.left} style:top={ANCHORS.engine.top}>
		{@render engineCard()}
	</div>
	<div class="anchor" style:left={ANCHORS.chassis.left} style:top={ANCHORS.chassis.top}>
		{@render chassisCard()}
	</div>
</div>

<style>
	.car-diagram {
		position: relative;
		width: 100%;
		max-width: 46rem;
		margin: 0 auto;
		aspect-ratio: 200 / 90;
	}

	.car-outline {
		display: block;
		width: 100%;
		height: 100%;
	}

	.anchor {
		position: absolute;
		transform: translateX(-50%);
	}
</style>
