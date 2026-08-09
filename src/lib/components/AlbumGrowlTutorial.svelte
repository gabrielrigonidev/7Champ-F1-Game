<script lang="ts">
	import { fly } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import PixelArt from './PixelArt.svelte';
	import { STAR_PALETTE, STAR_ROWS, TROPHY_PALETTE, TROPHY_ROWS } from '$lib/pixelArt';

	interface Props {
		onDone: () => void;
	}
	let { onDone }: Props = $props();

	interface Growl {
		title: string;
		body: string;
	}

	// A short, escalating tour — each growl teaches one album mechanic, ending
	// on a direct nudge back into the draft loop rather than just closing.
	const GROWLS: Growl[] = [
		{
			title: 'First stickers!',
			body: 'Every driver and team you finish a mini-season with gets added here — for good. This is your permanent collection.'
		},
		{
			title: 'Watch the border',
			body: 'That colored border is the pick’s tier — gray, yellow, red… and a pulsing gold border means you pulled a 90+ rating. The better the pick, the flashier the sticker.'
		},
		{
			title: 'Rare combos stand out',
			body: 'A dashed border with a star means that sticker came from a rare cross-era combo — a wild pairing that doesn’t come around often. Keep an eye out for those.'
		},
		{
			title: 'Fill out every era',
			body: 'Stickers are grouped by decade, 1950s through today. New decade pages only show up once you’ve actually collected something from them.'
		},
		{
			title: 'Ready for more?',
			body: 'Every mini-season adds to this album. Draft another grid and see who you pull next.'
		}
	];

	let step = $state(0);
	const total = GROWLS.length;
	const isLast = $derived(step === total - 1);
	const current = $derived(GROWLS[step]);
	const stepIndices = Array.from({ length: total }, (_, i) => i);

	function next() {
		if (isLast) {
			onDone();
			return;
		}
		step += 1;
	}

	function skip() {
		onDone();
	}
</script>

<div class="growl-stack">
	{#key step}
		<div class="growl card" in:fly={{ y: 16, duration: 220 }} out:fly={{ y: -8, duration: 150 }}>
			<button class="dismiss" onclick={skip} aria-label="Skip tutorial">×</button>
			<div class="growl-icon">
				{#if isLast}
					<PixelArt rows={TROPHY_ROWS} palette={TROPHY_PALETTE} cell={2.2} label="" />
				{:else}
					<PixelArt rows={STAR_ROWS} palette={STAR_PALETTE} cell={2.2} label="" />
				{/if}
			</div>
			<div class="growl-copy">
				<strong>{current.title}</strong>
				<p>{current.body}</p>
				<div class="growl-footer">
					<span class="progress">
						{#each stepIndices as i (i)}
							<span class="dot" class:active={i === step}></span>
						{/each}
					</span>
					{#if isLast}
						<a class="btn" href={resolve('/')} onclick={onDone}>Draw My Grid</a>
					{:else}
						<button class="btn btn-secondary" onclick={next}>Next</button>
					{/if}
				</div>
			</div>
		</div>
	{/key}
</div>

<style>
	.growl-stack {
		position: fixed;
		right: 1.25rem;
		bottom: 1.25rem;
		width: min(22rem, calc(100vw - 2.5rem));
		z-index: 50;
	}

	.growl {
		position: relative;
		display: flex;
		gap: 0.85rem;
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
	}

	.dismiss {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.2rem;
	}

	.dismiss:hover {
		color: var(--text);
	}

	.growl-icon {
		flex-shrink: 0;
		display: flex;
		align-items: flex-start;
		padding-top: 0.15rem;
	}

	.growl-copy {
		flex: 1;
		min-width: 0;
	}

	.growl-copy strong {
		display: block;
		margin-bottom: 0.3rem;
		padding-right: 1rem;
	}

	.growl-copy p {
		margin: 0 0 0.85rem;
		font-size: 0.85rem;
		color: var(--text-dim);
		line-height: 1.45;
	}

	.growl-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.progress {
		display: inline-flex;
		gap: 0.3rem;
	}

	.dot {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 50%;
		background: var(--border);
	}

	.dot.active {
		background: var(--accent);
	}

	.growl-footer .btn {
		text-decoration: none;
		font-size: 0.85rem;
		padding: 0.45rem 0.9rem;
	}
</style>
