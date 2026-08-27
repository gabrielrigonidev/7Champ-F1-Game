<script lang="ts">
	import { resolve } from '$app/paths';
	import { stickerAlbumState } from '$lib/state/stickerAlbumState.svelte';
	import StickerCard from '$lib/components/StickerCard.svelte';
	import StickerDetailModal from '$lib/components/StickerDetailModal.svelte';
	import AlbumGrowlTutorial from '$lib/components/AlbumGrowlTutorial.svelte';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { QUESTION_MARK_PALETTE, QUESTION_MARK_ROWS } from '$lib/pixelArt';
	import { stickerMilestoneProgress, type Sticker } from '$lib/album/stickers';

	const allStickers = $derived(Object.values(stickerAlbumState.stickers));
	const totalCount = $derived(allStickers.length);
	const milestone = $derived(stickerMilestoneProgress(totalCount));
	// First visit to a non-empty album: walk the player through it, then never again.
	const showTutorial = $derived(totalCount > 0 && !stickerAlbumState.hasSeenTutorial);

	const decades = $derived([...new Set(allStickers.map((s) => s.decade))].sort((a, b) => a - b));

	function stickersInDecade(list: Sticker[], decade: number) {
		return list.filter((s) => s.decade === decade).sort((a, b) => a.label.localeCompare(b.label));
	}

	// Purely a teaser, not a real "X remaining" count — the sticker universe
	// has no static catalog (see stickerMilestoneProgress's comment), so
	// there's nothing real to count down from. Just a nudge that more of F1
	// history is still out there to pull.
	const MYSTERY_TEASER_COUNT = 4;
	const mysteryTeaserSlots = Array.from({ length: MYSTERY_TEASER_COUNT }, (_, i) => i);

	let selectedSticker = $state<Sticker | null>(null);
</script>

<Seo
	title="Sticker Album"
	description="Every driver you've collected across your 7Champ F1 seasons — track your collection and unlock achievements."
	noindex
/>

<main>
	<h1>Sticker Album</h1>
	<p class="pill">{totalCount} sticker{totalCount === 1 ? '' : 's'} collected</p>

	<div class="milestone">
		<div
			class="milestone-track"
			role="progressbar"
			aria-valuemin={milestone.previousMilestone}
			aria-valuemax={milestone.nextMilestone}
			aria-valuenow={totalCount}
			aria-label="Progress to next sticker milestone"
		>
			<div class="milestone-fill" style="width: {milestone.progress * 100}%"></div>
		</div>
		<p class="milestone-caption">
			{milestone.nextMilestone - totalCount} more to the {milestone.nextMilestone}-sticker milestone
		</p>
	</div>

	{#if totalCount === 0}
		<p class="empty">
			No stickers yet. <a href={resolve('/')}>Play a mini-season</a> to start collecting.
		</p>
	{:else}
		{#each decades as decade (decade)}
			<section>
				<h2>{decade}s</h2>
				<div class="sticker-grid">
					{#each stickersInDecade(allStickers, decade) as sticker (sticker.kind + sticker.entityId)}
						<StickerCard {sticker} onOpen={(s) => (selectedSticker = s)} />
					{/each}
				</div>
			</section>
		{/each}

		<section class="mystery-section">
			<h2>???</h2>
			<p class="mystery-caption">
				Every driver and team across F1 history is still out there — keep drafting to find them.
			</p>
			<div class="sticker-grid">
				{#each mysteryTeaserSlots as i (i)}
					<div class="sticker-card mystery-card">
						<div class="icon">
							<PixelArt
								rows={QUESTION_MARK_ROWS}
								palette={QUESTION_MARK_PALETTE}
								cell={2.4}
								label=""
							/>
						</div>
						<span class="label">???</span>
					</div>
				{/each}
			</div>
		</section>
	{/if}
</main>

{#if showTutorial}
	<AlbumGrowlTutorial onDone={() => stickerAlbumState.markTutorialSeen()} />
{/if}

{#if selectedSticker}
	<StickerDetailModal sticker={selectedSticker} onClose={() => (selectedSticker = null)} />
{/if}

<style>
	main {
		max-width: 60rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.empty {
		color: var(--text-dim);
	}

	.milestone {
		margin: 0.75rem 0 1.5rem;
		max-width: 24rem;
	}

	.milestone-track {
		height: 0.6rem;
		border-radius: 999px;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		overflow: hidden;
	}

	.milestone-fill {
		height: 100%;
		background: var(--accent);
		transition: width 0.3s ease;
	}

	.milestone-caption {
		margin: 0.4rem 0 0;
		color: var(--text-dim);
		font-size: 0.8rem;
	}

	section {
		margin-bottom: 2rem;
	}

	section h2 {
		margin-bottom: 0.75rem;
	}

	.sticker-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.mystery-caption {
		margin: -0.35rem 0 0.75rem;
		color: var(--text-dim);
		font-size: 0.85rem;
	}

	.mystery-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		width: 7rem;
		padding: 0.75rem 0.5rem;
		border-radius: var(--radius);
		border: 2px dashed var(--border);
		text-align: center;
		opacity: 0.6;
	}

	.mystery-card .icon {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 2.5rem;
	}

	.mystery-card .label {
		font-size: 0.8rem;
		color: var(--text-dim);
	}
</style>
