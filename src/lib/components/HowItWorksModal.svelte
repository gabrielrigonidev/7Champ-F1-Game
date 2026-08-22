<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import PixelArt from './PixelArt.svelte';
	import {
		CAR_PALETTE,
		CAR_ROWS,
		DUEL_PALETTE,
		DUEL_ROWS,
		FLAG_PALETTE,
		FLAG_ROWS,
		TROPHY_PALETTE,
		TROPHY_ROWS
	} from '$lib/pixelArt';

	interface Props {
		onClose: () => void;
	}
	let { onClose }: Props = $props();

	interface Step {
		title: string;
		body: string;
		icon: string[];
		palette: Record<string, string>;
		cell: number;
	}

	const STEPS: Step[] = [
		{
			title: 'Choose your mode',
			body: 'Skill Duel puts 2 drivers in one shared car for a pure skill comparison. Garage Build pairs a driver with a mismatched engine and chassis.',
			icon: DUEL_ROWS,
			palette: DUEL_PALETTE,
			cell: 2.6
		},
		{
			title: 'Draft blind',
			body: 'Draw your grid blind from any F1 era, 1950 to today. Budget and up to 3 rerolls decide who you keep.',
			icon: FLAG_ROWS,
			palette: FLAG_PALETTE,
			cell: 2.8
		},
		{
			title: 'Lock in and race',
			body: 'Lock your grid and simulate a 5-round mini-season across real circuits.',
			icon: CAR_ROWS,
			palette: CAR_PALETTE,
			cell: 2.2
		},
		{
			title: 'Chase the title',
			body: "Climb the Drivers' or Constructors' standings — win either one to take the mini-season.",
			icon: TROPHY_ROWS,
			palette: TROPHY_PALETTE,
			cell: 2.8
		}
	];

	let step = $state(0);
	const total = STEPS.length;
	const isFirst = $derived(step === 0);
	const isLast = $derived(step === total - 1);
	const current = $derived(STEPS[step]);
	const stepIndices = Array.from({ length: total }, (_, i) => i);

	function next() {
		if (isLast) {
			onClose();
			return;
		}
		step += 1;
	}

	function back() {
		if (!isFirst) step -= 1;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
		else if (event.key === 'ArrowRight') next();
		else if (event.key === 'ArrowLeft') back();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Click-outside-to-close only; keyboard users already get Escape/Arrow
     navigation via the window listener below, and the visible close/nav
     buttons are all independently focusable and operable. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- eslint-disable-next-line svelte/a11y_click_events_have_key_events -->
<div class="backdrop" role="presentation" onclick={onClose} transition:fade={{ duration: 180 }}>
	<div
		class="modal"
		role="dialog"
		aria-modal="true"
		aria-label="How it works"
		tabindex="-1"
		onclick={(event) => event.stopPropagation()}
	>
		<button class="dismiss" onclick={onClose} aria-label="Close">×</button>

		{#key step}
			<div class="step" in:fly={{ x: 28, duration: 260 }} out:fly={{ x: -28, duration: 160 }}>
				<div class="step-icon">
					<PixelArt rows={current.icon} palette={current.palette} cell={current.cell} label="" />
				</div>
				<span class="step-number">Step {step + 1} of {total}</span>
				<h2>{current.title}</h2>
				<p>{current.body}</p>
			</div>
		{/key}

		<div class="modal-footer">
			<span class="progress">
				{#each stepIndices as i (i)}
					<button
						type="button"
						class="dot"
						class:active={i === step}
						onclick={() => (step = i)}
						aria-label={`Go to step ${i + 1}`}
					></button>
				{/each}
			</span>
			<div class="nav-buttons">
				{#if !isFirst}
					<button type="button" class="btn btn-secondary" onclick={back}>Back</button>
				{/if}
				<button type="button" class="btn" onclick={next}>{isLast ? 'Got it' : 'Next'}</button>
			</div>
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 90;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1.5rem;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		backdrop-filter: blur(3px);
	}

	.modal {
		position: relative;
		width: min(26rem, 100%);
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 2rem 1.75rem 1.5rem;
		box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
		overflow: hidden;
	}

	.dismiss {
		position: absolute;
		top: 0.6rem;
		right: 0.75rem;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1.3rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.3rem;
	}

	.dismiss:hover {
		color: var(--text);
	}

	.step {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 0.5rem;
		min-height: 12rem;
	}

	.step-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 3.25rem;
		margin-bottom: 0.4rem;
	}

	.step-number {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--warning);
	}

	.step h2 {
		margin: 0.15rem 0 0;
		font-size: 1.2rem;
	}

	.step p {
		margin: 0;
		color: var(--text-dim);
		font-size: 0.9rem;
		line-height: 1.5;
		max-width: 22rem;
	}

	.modal-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}

	.progress {
		display: inline-flex;
		gap: 0.35rem;
	}

	.dot {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--border);
		border: none;
		padding: 0;
		cursor: pointer;
	}

	.dot.active {
		background: var(--accent);
	}

	.nav-buttons {
		display: flex;
		gap: 0.6rem;
	}

	.nav-buttons .btn {
		font-size: 0.85rem;
		padding: 0.5rem 1rem;
	}
</style>
