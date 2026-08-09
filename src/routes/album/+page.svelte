<script lang="ts">
	import { resolve } from '$app/paths';
	import { stickerAlbumState } from '$lib/state/stickerAlbumState.svelte';
	import StickerCard from '$lib/components/StickerCard.svelte';
	import AlbumGrowlTutorial from '$lib/components/AlbumGrowlTutorial.svelte';
	import type { Sticker } from '$lib/album/stickers';

	const allStickers = $derived(Object.values(stickerAlbumState.stickers));
	const totalCount = $derived(allStickers.length);
	// First visit to a non-empty album: walk the player through it, then never again.
	const showTutorial = $derived(totalCount > 0 && !stickerAlbumState.hasSeenTutorial);

	const decades = $derived([...new Set(allStickers.map((s) => s.decade))].sort((a, b) => a - b));

	function stickersInDecade(list: Sticker[], decade: number) {
		return list.filter((s) => s.decade === decade).sort((a, b) => a.label.localeCompare(b.label));
	}
</script>

<main>
	<h1>Sticker Album</h1>
	<p class="pill">{totalCount} sticker{totalCount === 1 ? '' : 's'} collected</p>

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
						<StickerCard {sticker} />
					{/each}
				</div>
			</section>
		{/each}
	{/if}
</main>

{#if showTutorial}
	<AlbumGrowlTutorial onDone={() => stickerAlbumState.markTutorialSeen()} />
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
</style>
