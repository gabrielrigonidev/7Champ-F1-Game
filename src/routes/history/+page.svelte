<script lang="ts">
	import { fly } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import {
		matchHistoryState,
		SEVEN_CHAMP_TARGET,
		type AlbumEntry
	} from '$lib/state/matchHistoryState.svelte';
	import { buildHistoryShareText } from '$lib/album/historyShare';
	import { MODE_NAMES } from '$lib/format';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import NationalityFlag from '$lib/components/NationalityFlag.svelte';
	import { STAR_PALETTE, STAR_ROWS, TROPHY_PALETTE, TROPHY_ROWS } from '$lib/pixelArt';

	// Feature-detected the same way as the season-complete share card
	// (src/routes/play/+page.svelte) — native share sheet when available,
	// clipboard copy as the universal fallback.
	const shareSupported = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
	let copiedId = $state<string | null>(null);

	async function shareEntry(entry: AlbumEntry) {
		const text = buildHistoryShareText(entry);
		if (shareSupported) {
			try {
				await navigator.share({ title: '7Champ', text, url: window.location.origin });
			} catch (err) {
				if (err instanceof Error && err.name !== 'AbortError') throw err;
			}
			return;
		}
		await navigator.clipboard.writeText(text);
		copiedId = entry.id;
		setTimeout(() => (copiedId = null), 2000);
	}
</script>

<main>
	<div class="page-header">
		<h1>Match History</h1>
		<a class="btn" href={resolve('/')}>Play New Season</a>
	</div>

	<section class="achievement card">
		<div class="icon-circle">
			<PixelArt rows={TROPHY_ROWS} palette={TROPHY_PALETTE} cell={3} label="Trophy" />
		</div>
		<div>
			<h2>SevenChamp {matchHistoryState.achievements.sevenChampUnlocked ? 'Unlocked!' : ''}</h2>
			<p class="pill">
				{Math.min(matchHistoryState.achievements.matchesWon, SEVEN_CHAMP_TARGET)} / {SEVEN_CHAMP_TARGET}
				matches won
			</p>
		</div>
	</section>

	<section>
		<h2>Combos ({matchHistoryState.entries.length})</h2>
		{#if matchHistoryState.entries.length === 0}
			<p class="empty">No completed matches yet. Play a mini-season to fill this up.</p>
		{:else}
			<div class="table-scroll">
				<table>
					<thead>
						<tr>
							<th>Date</th>
							<th>Mode</th>
							<th>Picks</th>
							<th>Result</th>
							<th>Rare?</th>
							<th>Share</th>
						</tr>
					</thead>
					<tbody>
						{#each matchHistoryState.entries as entry, i (entry.id)}
							<tr in:fly={{ y: 8, duration: 200, delay: i * 40 }}>
								<td>{new Date(entry.completedAt).toLocaleDateString()}</td>
								<td>{MODE_NAMES[entry.mode]}</td>
								<td>
									{#each entry.picks as pick, i (i)}
										<div>
											{pick.driverLabel} (<NationalityFlag nationality={pick.driverNationality} />
											{pick.driverYear}) — {pick.carName} ({pick.carYear})
										</div>
									{/each}
								</td>
								<td
									><span class="won-cell">
										{#if entry.won}
											<PixelArt
												rows={TROPHY_ROWS}
												palette={TROPHY_PALETTE}
												cell={1.3}
												label="Won"
											/>
										{/if}
										{entry.won ? 'Won' : 'No win'} (D:P{entry.bestDriverPosition} · C:P{entry.bestConstructorPosition})
									</span></td
								>
								<td>
									{#if entry.rare}
										<PixelArt rows={STAR_ROWS} palette={STAR_PALETTE} cell={1.3} label="Rare" />
									{/if}
								</td>
								<td>
									<button class="btn btn-secondary share-btn" onclick={() => shareEntry(entry)}>
										{copiedId === entry.id ? 'Copied!' : 'Share'}
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
</main>

<style>
	main {
		max-width: 60rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.page-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
		margin-bottom: 1rem;
	}

	.page-header h1 {
		margin-bottom: 0;
	}

	.share-btn {
		padding: 0.4rem 0.8rem;
		font-size: 0.8rem;
	}

	.achievement {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 1rem 0 1.5rem;
	}

	.achievement h2 {
		margin-bottom: 0.4rem;
	}

	.empty {
		color: var(--text-dim);
	}

	.won-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
</style>
