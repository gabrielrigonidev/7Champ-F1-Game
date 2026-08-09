<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { browser } from '$app/environment';
	import { matchState } from '$lib/state/matchState.svelte';
	import { MODE_NAMES } from '$lib/format';
	import type { ChallengeInfo } from './+page.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let info = $state<ChallengeInfo>(data.info);
	let playerName = $state('');
	let joining = $state(false);
	let joinError = $state<string | null>(null);
	let refreshing = $state(false);
	let justPlayed = $state(false);

	const playedKey = `rivals:${data.challengeId}:played`;
	// Only touch localStorage in the browser — this page also runs during SSR,
	// where it doesn't exist. justPlayed covers this tab's own submit before
	// any reload would pick up the localStorage flag on its own.
	const alreadyPlayed = $derived(
		justPlayed || (browser && localStorage.getItem(playedKey) === '1')
	);

	const full = $derived(info.results.length >= 3);

	async function refresh() {
		refreshing = true;
		try {
			const res = await fetch(`/api/rivals/${data.challengeId}`);
			if (res.ok) info = (await res.json()) as ChallengeInfo;
		} finally {
			refreshing = false;
		}
	}

	async function play() {
		const name = playerName.trim();
		if (!name) return;
		joining = true;
		joinError = null;
		try {
			await matchState.joinChallenge(
				data.challengeId,
				info.challenge.seed,
				name,
				info.challenge.mode,
				info.challenge.budget_cap
			);
			if (!matchState.grid) {
				joinError = matchState.errorMessage ?? 'Failed to start your grid';
				return;
			}
			localStorage.setItem(playedKey, '1');
			justPlayed = true;
			goto(resolve('/play'));
		} finally {
			joining = false;
		}
	}
</script>

<main>
	<h1>Grid Rivals</h1>

	<div class="statline card">
		<span class="pill">{MODE_NAMES[info.challenge.mode]}</span>
		{#if info.challenge.budget_cap}
			<span class="pill budget-cap-pill">Budget Cap</span>
		{/if}
		<span>{info.results.length} / 3 joined</span>
	</div>

	{#if alreadyPlayed}
		<p class="empty">
			You've already played this challenge. Results below update as friends finish —
			<button class="link-btn" onclick={refresh} disabled={refreshing}>
				{refreshing ? 'Refreshing…' : 'refresh'}
			</button>.
		</p>
	{:else if full}
		<p class="empty">This challenge already has 3 players.</p>
	{:else}
		<section class="join card">
			<h2>Join this challenge</h2>
			<p>Enter your name, then draft and race your own mini-season on the same 5 tracks.</p>
			<div class="join-row">
				<input
					type="text"
					placeholder="Your name"
					bind:value={playerName}
					maxlength="40"
					disabled={joining}
				/>
				<button class="btn" onclick={play} disabled={joining || !playerName.trim()}>
					{joining ? 'Starting…' : 'Play'}
				</button>
			</div>
			{#if joinError}<p class="error">{joinError}</p>{/if}
		</section>
	{/if}

	<section>
		<h2>Results</h2>
		{#if info.results.length === 0}
			<p class="empty">No one has finished yet — be the first!</p>
		{:else}
			<div class="table-scroll">
				<table>
					<thead>
						<tr>
							<th>Player</th>
							<th>Drivers</th>
							<th>Constructors</th>
						</tr>
					</thead>
					<tbody>
						{#each info.results as result (result.player_name)}
							<tr>
								<td>{result.player_name}</td>
								<td>{result.best_driver_position ? `P${result.best_driver_position}` : '—'}</td>
								<td>
									{result.best_constructor_position ? `P${result.best_constructor_position}` : '—'}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if !alreadyPlayed}
				<button class="btn btn-secondary" onclick={refresh} disabled={refreshing}>
					{refreshing ? 'Refreshing…' : 'Refresh results'}
				</button>
			{/if}
		{/if}
	</section>
</main>

<style>
	main {
		max-width: 44rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.statline {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1.5rem;
		color: var(--text-dim);
	}

	.budget-cap-pill {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-text);
	}

	.join {
		margin-bottom: 2rem;
	}

	.join h2 {
		margin-bottom: 0.4rem;
	}

	.join p {
		color: var(--text-dim);
		margin: 0 0 0.75rem;
	}

	.join-row {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.join-row input {
		flex: 1;
		min-width: 12rem;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.6rem 0.8rem;
		color: var(--text);
		font-family: inherit;
		font-size: 0.95rem;
	}

	.join-row input:focus {
		outline: 2px solid var(--accent);
		outline-offset: -1px;
	}

	.link-btn {
		background: none;
		border: none;
		padding: 0;
		color: var(--warning);
		font-family: inherit;
		font-size: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	.link-btn:hover {
		color: var(--accent-hover);
	}

	.empty {
		color: var(--text-dim);
		margin-bottom: 1.5rem;
	}

	.error {
		color: var(--accent);
	}

	section h2 {
		margin-bottom: 0.75rem;
	}

	table {
		margin-bottom: 0.75rem;
	}
</style>
