<script lang="ts">
	interface Props {
		layoutPath?: string;
		/**
		 * Some traced sources encode the circuit as a closed ribbon (both
		 * road edges, real width baked in) instead of a single centerline —
		 * those must be filled, not stroked, or the seam where the ribbon
		 * closes shows as a stray open tail.
		 */
		layoutFill?: boolean;
	}
	let { layoutPath, layoutFill = false }: Props = $props();

	// Simple oval-with-a-kink shown for tracks whose exact layout isn't
	// confidently known — better than guessing a wrong shape.
	const GENERIC_PATH =
		'M30,60 C30,30 70,15 100,15 C140,15 175,35 170,60 C167,75 150,72 145,60 C140,48 120,48 118,62 C116,78 90,90 60,88 C40,86 30,78 30,60 Z';

	const d = $derived(layoutPath ?? GENERIC_PATH);
</script>

<svg
	class="track-diagram"
	viewBox="0 0 200 120"
	width="220"
	height="130"
	role="img"
	aria-label="Circuit layout"
>
	{#if layoutFill}
		<path {d} fill="var(--accent)" stroke="none" />
	{:else}
		<path {d} fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" />
	{/if}
</svg>

<style>
	.track-diagram {
		display: block;
		margin: 0 auto;
	}
</style>
