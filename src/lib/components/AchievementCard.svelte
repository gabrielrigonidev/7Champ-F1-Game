<script lang="ts">
	import PixelArt from './PixelArt.svelte';
	import {
		QUESTION_MARK_PALETTE,
		QUESTION_MARK_ROWS,
		TROPHY_BRONZE_PALETTE,
		TROPHY_PALETTE,
		TROPHY_ROWS,
		TROPHY_SILVER_PALETTE
	} from '$lib/pixelArt';
	import type { AchievementDef } from '$lib/album/achievements';

	interface Props {
		def: AchievementDef;
		/** ISO timestamp of when this unlocked, or null if still locked. */
		unlockedAt: string | null;
	}
	let { def, unlockedAt }: Props = $props();

	const unlocked = $derived(unlockedAt !== null);

	const rarityPalette = {
		common: TROPHY_BRONZE_PALETTE,
		rare: TROPHY_SILVER_PALETTE,
		legendary: TROPHY_PALETTE
	} as const;

	const unlockedDate = $derived(
		unlockedAt ? new Date(unlockedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : null
	);
</script>

<div class="achievement-card rarity-{def.rarity}" class:locked={!unlocked}>
	<div class="icon">
		{#if unlocked}
			<PixelArt rows={TROPHY_ROWS} palette={rarityPalette[def.rarity]} cell={2} label="" />
		{:else}
			<PixelArt rows={QUESTION_MARK_ROWS} palette={QUESTION_MARK_PALETTE} cell={2.2} label="" />
		{/if}
	</div>
	<div class="copy">
		<strong class="name">{def.name}</strong>
		<span class="description">{def.description}</span>
		{#if unlocked}
			<span class="unlocked-at">Unlocked {unlockedDate}</span>
		{/if}
	</div>
</div>

<style>
	.achievement-card {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		padding: 0.75rem 0.9rem;
		border-radius: var(--radius);
		border: 2px solid var(--border);
		background: var(--bg-elevated-2);
	}

	.icon {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
	}

	.copy {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.name {
		font-size: 0.9rem;
	}

	.description {
		font-size: 0.78rem;
		color: var(--text-dim);
		line-height: 1.35;
	}

	.unlocked-at {
		margin-top: 0.15rem;
		font-size: 0.7rem;
		color: var(--text-dim);
	}

	.locked {
		opacity: 0.55;
	}

	.locked .name,
	.locked .description {
		color: var(--text-dim);
	}

	.rarity-common:not(.locked) {
		border-color: #b8860b;
	}

	.rarity-rare:not(.locked) {
		border-color: #d4d8dd;
		box-shadow: 0 0 10px color-mix(in srgb, #d4d8dd 30%, transparent);
	}

	.rarity-legendary:not(.locked) {
		border-color: #f5c518;
		box-shadow: 0 0 16px color-mix(in srgb, #f5c518 55%, transparent);
		animation: legendary-pulse 1.6s ease-in-out infinite;
	}

	@keyframes legendary-pulse {
		0%,
		100% {
			box-shadow: 0 0 10px color-mix(in srgb, #f5c518 40%, transparent);
		}
		50% {
			box-shadow: 0 0 20px color-mix(in srgb, #f5c518 70%, transparent);
		}
	}
</style>
