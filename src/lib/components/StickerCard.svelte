<script lang="ts">
	import PixelArt from './PixelArt.svelte';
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
		onOpen: (sticker: Sticker) => void;
	}
	let { sticker, onOpen }: Props = $props();
</script>

<button
	type="button"
	class="sticker-card tier-{sticker.tier}"
	class:rare={sticker.rareVariant}
	onclick={() => onOpen(sticker)}
>
	{#if sticker.rareVariant}
		<span class="rare-badge">
			<PixelArt rows={STAR_ROWS} palette={STAR_PALETTE} cell={1} label="Rare" />
		</span>
	{/if}
	<div class="icon">
		{#if sticker.kind === 'driver'}
			<PixelArt rows={WHEEL_ROWS} palette={WHEEL_PALETTE} cell={2} label="" />
		{:else}
			<PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={1.3} label="" />
		{/if}
	</div>
	<strong class="label">{sticker.label}</strong>
	<span class="decade">{sticker.decade}s</span>
</button>

<style>
	.sticker-card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		width: 7rem;
		padding: 0.75rem 0.5rem;
		border-radius: var(--radius);
		border: 2px solid var(--border);
		background: var(--bg-elevated-2);
		text-align: center;
		font: inherit;
		color: var(--text);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			transform 0.15s ease;
	}

	.sticker-card:hover {
		transform: translateY(-2px);
	}

	.icon {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 2.5rem;
	}

	.label {
		font-size: 0.8rem;
		line-height: 1.2;
	}

	.decade {
		font-size: 0.7rem;
		color: var(--text-dim);
	}

	.rare-badge {
		position: absolute;
		top: -0.4rem;
		right: -0.4rem;
	}

	.tier-low {
		border-color: var(--border);
	}

	.tier-mid {
		border-color: var(--warning);
	}

	.tier-high {
		border-color: var(--accent);
		box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 45%, transparent);
	}

	.tier-elite {
		border-color: #f5c518;
		box-shadow: 0 0 16px color-mix(in srgb, #f5c518 60%, transparent);
		animation: elite-pulse 1.6s ease-in-out infinite;
	}

	.rare {
		border-style: dashed;
	}

	@keyframes elite-pulse {
		0%,
		100% {
			box-shadow: 0 0 10px color-mix(in srgb, #f5c518 45%, transparent);
		}
		50% {
			box-shadow: 0 0 22px color-mix(in srgb, #f5c518 75%, transparent);
		}
	}
</style>
