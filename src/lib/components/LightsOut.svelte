<script lang="ts">
	import { onDestroy } from 'svelte';
	import PixelArt from './PixelArt.svelte';
	import { LIGHT_LIT_PALETTE, LIGHT_ROWS, LIGHT_UNLIT_PALETTE } from '$lib/pixelArt';

	interface Props {
		onDone: () => void;
	}
	let { onDone }: Props = $props();

	const LIGHT_COUNT = 5;
	const LIGHT_STEP_MS = 350;
	const HOLD_MS = 500;
	const OUT_MS = 700;

	let litCount = $state(0);
	let phase = $state<'lighting' | 'out'>('lighting');

	// Guards every step below so a mid-animation unmount (e.g. the player
	// navigates away from /play) can never fire onDone or touch state after
	// the component is gone.
	let cancelled = false;

	function sleep(ms: number) {
		return new Promise<void>((resolve) => setTimeout(resolve, ms));
	}

	async function run() {
		for (let i = 1; i <= LIGHT_COUNT; i++) {
			if (cancelled) return;
			litCount = i;
			await sleep(LIGHT_STEP_MS);
		}
		if (cancelled) return;
		await sleep(HOLD_MS);
		if (cancelled) return;
		phase = 'out';
		await sleep(OUT_MS);
		if (!cancelled) onDone();
	}

	run();

	onDestroy(() => {
		cancelled = true;
	});
</script>

<div class="lights-out">
	<div class="gantry">
		{#each Array.from({ length: LIGHT_COUNT }, (_, i) => i) as i (i)}
			<PixelArt
				rows={LIGHT_ROWS}
				palette={phase === 'lighting' && litCount > i ? LIGHT_LIT_PALETTE : LIGHT_UNLIT_PALETTE}
				cell={10}
				label=""
			/>
		{/each}
	</div>
	{#if phase === 'out'}
		<p class="flash">Lights Out!</p>
	{/if}
</div>

<style>
	.lights-out {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.5rem;
		padding: 2.5rem 0;
		min-height: 8rem;
	}

	.gantry {
		display: flex;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: var(--bg-elevated-2);
		border-radius: var(--radius);
		border: 1px solid var(--border);
	}

	.flash {
		font-size: 2rem;
		font-weight: 900;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--accent);
		margin: 0;
		animation: flash-pop 0.7s ease-out;
	}

	@keyframes flash-pop {
		0% {
			transform: scale(0.6);
			opacity: 0;
		}
		30% {
			transform: scale(1.15);
			opacity: 1;
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}
</style>
