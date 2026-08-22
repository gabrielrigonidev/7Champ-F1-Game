<script lang="ts">
	import { fade } from 'svelte/transition';
	import PixelArt from './PixelArt.svelte';
	import NationalityFlag from './NationalityFlag.svelte';
	import RatingBadge from './RatingBadge.svelte';
	import {
		CAR_PALETTE,
		CAR_ROWS,
		STAR_PALETTE,
		STAR_ROWS,
		WHEEL_PALETTE,
		WHEEL_ROWS
	} from '$lib/pixelArt';
	import type { Sticker } from '$lib/album/stickers';

	interface Props {
		sticker: Sticker;
		onClose: () => void;
	}
	let { sticker, onClose }: Props = $props();

	const collectedDate = $derived(
		new Date(sticker.firstCollectedAt).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		})
	);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Click-outside closes; keyboard users get Escape via the window listener
     above, and the close button is independently focusable. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- eslint-disable-next-line svelte/a11y_click_events_have_key_events -->
<div class="backdrop" role="presentation" onclick={onClose} transition:fade={{ duration: 180 }}>
	<div
		class="modal tier-{sticker.tier}"
		role="dialog"
		aria-modal="true"
		aria-label={sticker.label}
		tabindex="-1"
		onclick={(event) => event.stopPropagation()}
	>
		<button type="button" class="dismiss" onclick={onClose} aria-label="Close">×</button>

		{#if sticker.rareVariant}
			<span class="rare-badge">
				<PixelArt rows={STAR_ROWS} palette={STAR_PALETTE} cell={1.6} label="Rare" />
			</span>
		{/if}

		<div class="icon">
			{#if sticker.kind === 'driver'}
				<PixelArt rows={WHEEL_ROWS} palette={WHEEL_PALETTE} cell={3.2} label="" />
			{:else}
				<PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={2.2} label="" />
			{/if}
		</div>

		<h2>{sticker.label}</h2>
		<div class="subline">
			<span class="pill">{sticker.kind === 'driver' ? 'Driver' : 'Team'}</span>
			{#if sticker.nationality}
				<NationalityFlag nationality={sticker.nationality} />
			{/if}
		</div>

		<RatingBadge value={sticker.rating} />

		<div class="stat-grid">
			<div class="stat-tile">
				<strong>{sticker.sourceYear ?? `${sticker.decade}s`}</strong>
				<span>Season</span>
			</div>
			<div class="stat-tile">
				<strong>{sticker.seasonWins ?? '—'}</strong>
				<span>Wins</span>
			</div>
			<div class="stat-tile">
				<strong>{sticker.seasonPoints ?? '—'}</strong>
				<span>Points</span>
			</div>
			<div class="stat-tile">
				<strong>{sticker.seasonPosition !== null ? `P${sticker.seasonPosition}` : '—'}</strong>
				<span>Standing</span>
			</div>
		</div>

		<p class="footnote">Collected {collectedDate}</p>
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
		width: min(22rem, 100%);
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		background: var(--bg-elevated);
		border: 2px solid var(--border);
		border-radius: var(--radius);
		padding: 2rem 1.5rem 1.5rem;
		box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
	}

	.modal.tier-mid {
		border-color: var(--warning);
	}

	.modal.tier-high {
		border-color: var(--accent);
		box-shadow: 0 0 24px color-mix(in srgb, var(--accent) 40%, transparent);
	}

	.modal.tier-elite {
		border-color: #f5c518;
		box-shadow: 0 0 28px color-mix(in srgb, #f5c518 50%, transparent);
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

	.rare-badge {
		position: absolute;
		top: -0.6rem;
		left: -0.6rem;
	}

	.icon {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 3.5rem;
		margin-bottom: 0.5rem;
	}

	h2 {
		margin: 0 0 0.4rem;
		font-size: 1.25rem;
	}

	.subline {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 0.75rem;
	}

	.stat-grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
		width: 100%;
		margin-top: 1rem;
	}

	.stat-tile {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.5rem 0.25rem;
		border-radius: var(--radius);
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
	}

	.stat-tile strong {
		font-size: 1.05rem;
	}

	.stat-tile span {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--text-dim);
	}

	.footnote {
		margin: 1.1rem 0 0;
		font-size: 0.78rem;
		color: var(--text-dim);
	}
</style>
