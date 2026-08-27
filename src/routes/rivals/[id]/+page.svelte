<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { browser } from '$app/environment';
	import { matchState } from '$lib/state/matchState.svelte';
	import { authState } from '$lib/state/authState.svelte';
	import { MODE_NAMES, formatDriverName } from '$lib/format';
	import { runFullMiniSeason } from '$lib/sim/runFullMiniSeason';
	import { constructorStandings, type CarAssignment } from '$lib/sim/scoreboard';
	import LoadingOverlay from '$lib/components/LoadingOverlay.svelte';
	import NationalityFlag from '$lib/components/NationalityFlag.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import type { ChallengeInfo } from './+page.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let info = $state<ChallengeInfo>(data.info);
	// Prefilled (not locked) from the signed-in Google/email profile — the
	// page is already gated to logged-in users, so this is available as soon
	// as the component mounts.
	let playerName = $state(
		authState.user?.user_metadata?.full_name ??
			authState.user?.user_metadata?.name ??
			authState.user?.email ??
			''
	);
	let joining = $state(false);
	let joinError = $state<string | null>(null);
	let now = $state(Date.now());

	const joinedKey = `rivals:${data.challengeId}:playerName`;
	let joinedName = $state<string | null>(browser ? localStorage.getItem(joinedKey) : null);

	const deadlineMs = $derived(new Date(info.challenge.join_deadline).getTime());
	const deadlinePassed = $derived(now >= deadlineMs);
	const full = $derived(info.players.length >= 3);
	const canJoin = $derived(!joinedName && !info.locked && !deadlinePassed && !full);
	const secondsLeft = $derived(Math.max(0, Math.round((deadlineMs - now) / 1000)));

	async function refresh() {
		const res = await fetch(`/api/rivals/${data.challengeId}`);
		if (res.ok) info = (await res.json()) as ChallengeInfo;
	}

	// Live-ish lobby: a 1s ticker for the join-window countdown, and a
	// slower network poll for actual player/lock state — stops polling once
	// this challenge has locked, since nothing about it changes after that.
	onMount(() => {
		const tick = setInterval(() => (now = Date.now()), 1000);
		const poll = setInterval(() => {
			if (!info.locked) refresh();
		}, 4000);
		return () => {
			clearInterval(tick);
			clearInterval(poll);
		};
	});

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
			const resolvedName = matchState.challengePlayerName ?? name;
			joinedName = resolvedName;
			localStorage.setItem(joinedKey, resolvedName);
			goto(resolve('/play'));
		} finally {
			joining = false;
		}
	}

	const seasonResult = $derived.by(() => {
		if (!info.locked || !info.finalGrid) return null;
		return runFullMiniSeason(info.finalGrid, info.challenge.seed);
	});

	const driverStandings = $derived.by(() => {
		if (!seasonResult) return [];
		return Object.entries(seasonResult.standings)
			.map(([slotIndex, points]) => ({ slotIndex: Number(slotIndex), points }))
			.sort((a, b) => b.points - a.points);
	});

	const carAssignments: CarAssignment[] = $derived(
		info.finalGrid?.map((s) => ({
			slotIndex: s.slotIndex,
			constructorId: s.car.constructorId,
			sourceYear: s.car.sourceYear
		})) ?? []
	);

	const constructorStandingsSorted = $derived(
		seasonResult ? constructorStandings(carAssignments, seasonResult.standings) : []
	);

	function slotFor(slotIndex: number) {
		return info.finalGrid?.find((s) => s.slotIndex === slotIndex) ?? null;
	}
</script>

<Seo
	title="Grid Rivals Challenge"
	description="Join a shared F1 grid challenge before the draft window closes."
	noindex
/>

<main>
	<h1>Grid Rivals</h1>

	<div class="statline card">
		<span class="pill">{MODE_NAMES[info.challenge.mode]}</span>
		{#if info.challenge.budget_cap}
			<span class="pill budget-cap-pill">Budget Cap</span>
		{/if}
		<span>{info.players.length} / 3 joined</span>
		{#if !info.locked && !deadlinePassed}
			<span
				>Join window closes in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(
					2,
					'0'
				)}</span
			>
		{/if}
	</div>

	{#if canJoin}
		<section class="join card">
			<h2>Join this challenge</h2>
			<p>
				Enter your name, then draft your own picks into the shared grid — everyone races the same
				one mini-season together.
			</p>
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
	{:else if !joinedName && !info.locked}
		<p class="empty">
			{#if full}
				This challenge already has 3 players.
			{:else}
				The join window for this challenge has closed.
			{/if}
		</p>
	{:else if joinedName && !info.locked}
		<p class="empty">
			You're in as <strong>{joinedName}</strong> — draft your grid in the tab where you started, then
			come back here once everyone's done.
		</p>
	{/if}

	<section>
		<h2>Lobby</h2>
		{#if info.players.length === 0}
			<p class="empty">No one has joined yet — be the first!</p>
		{:else}
			<ul class="player-list">
				{#each info.players as p (p.playerName)}
					<li>
						<span class="player-name">{p.playerName}</span>
						<span class="pill status-pill" class:status-done={p.status === 'done'}>
							{p.status === 'done' ? 'Drafted' : 'Drafting…'}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	{#if info.locked && info.finalGrid}
		<section>
			<h2>Results</h2>
			<div class="scoreboards">
				<div>
					<h3>Drivers</h3>
					<div class="table-scroll">
						<table>
							<thead>
								<tr>
									<th>#</th>
									<th>Driver</th>
									<th>Points</th>
								</tr>
							</thead>
							<tbody>
								{#each driverStandings as entry, i (entry.slotIndex)}
									{@const slot = slotFor(entry.slotIndex)}
									<tr class:player={slot?.ownerName === joinedName}>
										<td>{i + 1}</td>
										<td>
											{slot ? formatDriverName(slot.driver) : `#${entry.slotIndex + 1}`}
											{#if slot}<NationalityFlag nationality={slot.driver.nationality} />{/if}
											{#if slot?.ownerName}<span class="owner-tag">{slot.ownerName}</span>{/if}
										</td>
										<td>{entry.points}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
				<div>
					<h3>Constructors</h3>
					<div class="table-scroll">
						<table>
							<thead>
								<tr>
									<th>#</th>
									<th>Car</th>
									<th>Points</th>
								</tr>
							</thead>
							<tbody>
								{#each constructorStandingsSorted as entry, i (entry.key)}
									{@const owners = entry.slotIndices
										.map((idx) => slotFor(idx)?.ownerName)
										.filter((n): n is string => !!n)}
									<tr class:player={owners.includes(joinedName ?? '')}>
										<td>{i + 1}</td>
										<td>
											{slotFor(entry.slotIndices[0])?.car.name ?? 'Unknown'}
											{#if owners.length}<span class="owner-tag">{owners.join(', ')}</span>{/if}
										</td>
										<td>{entry.points}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</section>
	{/if}
</main>

{#if joining}
	<LoadingOverlay message="Joining the challenge…" />
{/if}

<style>
	main {
		max-width: 44rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.statline {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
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
		margin-bottom: 1.5rem;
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

	.empty {
		color: var(--text-dim);
		margin-bottom: 1.5rem;
	}

	.empty strong {
		color: var(--warning);
	}

	.error {
		color: var(--accent);
	}

	section h2 {
		margin-bottom: 0.75rem;
	}

	.player-list {
		list-style: none;
		padding: 0;
		margin: 0 0 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.player-list li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.6rem 0.9rem;
	}

	.player-name {
		font-weight: 700;
	}

	.status-pill {
		color: var(--warning);
	}

	.status-pill.status-done {
		color: var(--accent-hover);
		border-color: var(--accent);
	}

	.scoreboards {
		display: flex;
		gap: 2rem;
		flex-wrap: wrap;
	}

	.scoreboards > div {
		flex: 1;
		min-width: 16rem;
	}

	table {
		margin-bottom: 0.75rem;
	}

	tr.player td {
		color: var(--accent);
		font-weight: 700;
	}

	.owner-tag {
		display: inline-block;
		margin-left: 0.4rem;
		font-size: 0.75rem;
		color: var(--text-dim);
	}

	tr.player .owner-tag {
		color: var(--accent-hover);
	}
</style>
