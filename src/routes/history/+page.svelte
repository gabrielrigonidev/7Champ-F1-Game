<script lang="ts">
	import { fly } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import {
		matchHistoryState,
		type AlbumEntry,
		type AlbumPick
	} from '$lib/state/matchHistoryState.svelte';
	import { ACHIEVEMENTS, type AchievementRarity } from '$lib/album/achievements';
	import { buildHistoryShareText } from '$lib/album/historyShare';
	import { MODE_NAMES } from '$lib/format';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import NationalityFlag from '$lib/components/NationalityFlag.svelte';
	import Tooltip from '$lib/components/Tooltip.svelte';
	import LoginNudge from '$lib/components/LoginNudge.svelte';
	import AchievementCard from '$lib/components/AchievementCard.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { STAR_PALETTE, STAR_ROWS, TROPHY_PALETTE, TROPHY_ROWS } from '$lib/pixelArt';

	const RARITY_ORDER: AchievementRarity[] = ['common', 'rare', 'legendary'];
	const RARITY_LABEL: Record<AchievementRarity, string> = {
		common: 'Common',
		rare: 'Rare',
		legendary: 'Legendary'
	};
	const unlockedCount = $derived(Object.keys(matchHistoryState.achievements.unlocked).length);

	function achievementsInRarity(rarity: AchievementRarity) {
		return ACHIEVEMENTS.filter((def) => def.rarity === rarity);
	}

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

	// Mode 1's 2 picks always share 1 car (isSharedCar) — group them so the
	// car name/year prints once instead of once per driver. Mode 2's single
	// pick is already its own group of 1, so this needs no mode check.
	function groupPicksByCar(picks: AlbumPick[]) {
		const groups: { drivers: AlbumPick[]; carName: string; carYear: number }[] = [];
		for (const pick of picks) {
			const last = groups[groups.length - 1];
			if (last && last.carName === pick.carName && last.carYear === pick.carYear) {
				last.drivers.push(pick);
			} else {
				groups.push({ drivers: [pick], carName: pick.carName, carYear: pick.carYear });
			}
		}
		return groups;
	}
</script>

<Seo
	title="Match History"
	description="Review your past 7Champ mini-seasons, results, and achievements."
	noindex
/>

<main>
	<div class="page-header">
		<h1>Match History</h1>
		<a class="btn" href={resolve('/')}>Play New Season</a>
	</div>

	{#if matchHistoryState.entries.length > 0}
		<LoginNudge
			storageKey="loginNudgeHistory"
			message="This history only lives on this device right now — sign in to save it to your account."
			redirectTo={resolve('/history')}
		/>
	{/if}

	<section class="achievements">
		<h2>Achievements ({unlockedCount}/{ACHIEVEMENTS.length})</h2>
		{#each RARITY_ORDER as rarity (rarity)}
			<div class="rarity-group">
				<h3>{RARITY_LABEL[rarity]}</h3>
				<div class="achievement-grid">
					{#each achievementsInRarity(rarity) as def (def.id)}
						<AchievementCard
							{def}
							unlockedAt={matchHistoryState.achievements.unlocked[def.id] ?? null}
						/>
					{/each}
				</div>
			</div>
		{/each}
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
							<th
								>Rare?
								<Tooltip
									text="Rare combos mix eras — your driver(s) and car add up to a 20+ year gap. The bigger the mismatch, the rarer the pick."
								/></th
							>
							<th>Share</th>
						</tr>
					</thead>
					<tbody>
						{#each matchHistoryState.entries as entry, i (entry.id)}
							<tr in:fly={{ y: 8, duration: 200, delay: i * 40 }}>
								<td>{new Date(entry.completedAt).toLocaleDateString()}</td>
								<td>
									{MODE_NAMES[entry.mode]}
									{#if entry.isGridRivals}
										<span class="pill rivals-pill">Grid Rivals</span>
									{/if}
								</td>
								<td>
									{#each groupPicksByCar(entry.picks) as group, gi (gi)}
										<div>
											{#each group.drivers as pick, di (di)}
												{#if di > 0}<span class="driver-sep"> &amp; </span>{/if}{pick.driverLabel}
												(<NationalityFlag nationality={pick.driverNationality} />
												{pick.driverYear})
											{/each}
											— {group.carName} ({group.carYear})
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

	.achievements {
		margin: 1rem 0 2rem;
	}

	.rarity-group {
		margin-top: 1rem;
	}

	.rarity-group h3 {
		margin-bottom: 0.6rem;
		font-size: 0.85rem;
		color: var(--text-dim);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.achievement-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
		gap: 0.75rem;
	}

	.empty {
		color: var(--text-dim);
	}

	.rivals-pill {
		margin-left: 0.4rem;
		font-size: 0.7rem;
		padding: 0.15rem 0.55rem;
		color: var(--accent-hover);
		border-color: var(--accent);
	}

	.won-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}
</style>
