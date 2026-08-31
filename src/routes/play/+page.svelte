<script lang="ts">
	import { fade, fly, slide } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { matchState } from '$lib/state/matchState.svelte';
	import { MINI_SEASON_RACE_COUNT } from '$lib/sim/miniSeason';
	import { MODE_NAMES, formatCarName, formatDriverName, formatLevel, statLevel } from '$lib/format';
	import { costFromRating } from '$lib/ratingEngine/costFromRating';
	import { EVENT_POLARITY, type RaceEvent } from '$lib/sim/types';
	import RaceLoader from '$lib/components/RaceLoader.svelte';
	import LightsOut from '$lib/components/LightsOut.svelte';
	import LoadingOverlay from '$lib/components/LoadingOverlay.svelte';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import TrackDiagram from '$lib/components/TrackDiagram.svelte';
	import RatingBadge from '$lib/components/RatingBadge.svelte';
	import NationalityFlag from '$lib/components/NationalityFlag.svelte';
	import EngineChassisDiagram from '$lib/components/EngineChassisDiagram.svelte';
	import ExtremeMismatchBadge from '$lib/components/ExtremeMismatchBadge.svelte';
	import LoginNudge from '$lib/components/LoginNudge.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { matchHistoryState } from '$lib/state/matchHistoryState.svelte';
	import {
		CARD_BACK_PALETTE,
		CARD_BACK_ROWS,
		CAR_PALETTE,
		CAR_ROWS,
		HELMET_PALETTE,
		HELMET_ROWS,
		TROPHY_BRONZE_PALETTE,
		TROPHY_PALETTE,
		TROPHY_ROWS,
		TROPHY_SILVER_PALETTE
	} from '$lib/pixelArt';

	function medalPalette(position: number): Record<string, string> {
		if (position === 2) return TROPHY_SILVER_PALETTE;
		if (position === 3) return TROPHY_BRONZE_PALETTE;
		return TROPHY_PALETTE;
	}

	function labelForSlotIndex(slotIndex: number) {
		const slot = matchState.grid?.find((s) => s.slotIndex === slotIndex);
		return slot ? formatDriverName(slot.driver) : `#${slotIndex + 1}`;
	}

	function nationalityForSlotIndex(slotIndex: number) {
		return matchState.grid?.find((s) => s.slotIndex === slotIndex)?.driver.nationality ?? '';
	}

	// Grid Rivals only: which other joined player (if any) owns this slot —
	// undefined for AI-filled slots and for the viewer's own slots (already
	// highlighted separately via isPlayerPick).
	function ownerForSlotIndex(slotIndex: number) {
		const slot = matchState.grid?.find((s) => s.slotIndex === slotIndex);
		return slot?.ownerName && slot.ownerName !== matchState.challengePlayerName
			? slot.ownerName
			: null;
	}

	function ownersForSlotIndices(slotIndices: number[]) {
		return slotIndices.map(ownerForSlotIndex).filter((n): n is string => !!n);
	}

	// Budget Cap frames the same numbers as a real F1-style $ market cap;
	// normal mode keeps the plain abstract-point display.
	function formatBudget(value: number) {
		return matchState.budgetCapEnabled ? `$${value}M` : `${value}`;
	}

	// Drives the budget meter bar's fill/color and the contextual nudge copy
	// below it — makes the weight of each pick legible at a glance instead of
	// only readable from the raw "$X / $140M" number.
	const budgetPercent = $derived(
		matchState.startingBudgetForMatch > 0
			? Math.max(0, Math.min(1, matchState.budgetRemaining / matchState.startingBudgetForMatch))
			: 0
	);
	const budgetSeverity = $derived(
		budgetPercent <= 0.15 ? 'critical' : budgetPercent <= 0.4 ? 'tight' : 'ok'
	);

	function lockInOrSubmit() {
		if (matchState.challengeId) {
			matchState.submitChallengeDraft();
		} else {
			matchState.lockIn();
		}
	}

	// Reaction animation only fires for events naming one of the player's own
	// drivers — filler-driver events (or track-wide ones like rain) stay plain.
	function eventClass(event: RaceEvent): string {
		if (event.slotIndex === undefined) return '';
		if (!matchState.playerSlotIndices.includes(event.slotIndex)) return '';
		const polarity = EVENT_POLARITY[event.type];
		return polarity === 'neutral' ? '' : `event-${polarity}`;
	}

	function carLabelForStanding(slotIndices: number[]) {
		const slot = matchState.grid?.find((s) => slotIndices.includes(s.slotIndex));
		return slot ? formatCarName(slot.car) : 'Unknown';
	}

	function nextRevealLabel() {
		const drivers = matchState.playerSlots.length;
		if (matchState.revealStep < drivers) {
			return drivers > 1 ? `Draw Driver ${matchState.revealStep + 1}` : 'Draw Driver';
		}
		if (matchState.mode === 2) {
			return matchState.revealStep === drivers ? 'Draw Engine' : 'Draw Chassis';
		}
		return 'Draw Car';
	}

	const SHUFFLE_DURATION_MS = 700;

	function sleep(ms: number) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	// The card currently mid-shuffle animation (drawing or rerolling), or null.
	let shufflingSquareIndex = $state<number | null>(null);

	async function drawNext() {
		if (matchState.revealComplete) return;
		shufflingSquareIndex = matchState.revealStep;
		await sleep(SHUFFLE_DURATION_MS);
		matchState.revealNextPick();
		shufflingSquareIndex = null;
	}

	async function rerollCurrentCard() {
		if (!matchState.currentRevealTarget || !matchState.canReroll) return;
		shufflingSquareIndex = matchState.revealStep - 1;
		await matchState.reroll();
		shufflingSquareIndex = null;
	}

	// Shown between "Start Race" and the car/event loader so the car never
	// animates before the starting lights finish their sequence.
	let showLightsOut = $state(false);
	function handleLightsOutDone() {
		showLightsOut = false;
		matchState.runCurrentRace();
	}

	// Collapsed by default once a race finishes, so the classification (the
	// actual result) reads as the star of the screen — reset per race since
	// this state outlives the {#key raceIndex} block it's rendered inside.
	let eventsExpanded = $state(false);
	function goToNextRace() {
		eventsExpanded = false;
		matchState.advanceRace();
	}

	let copied = $state(false);
	async function copyShareGrid() {
		if (!matchState.shareGrid) return;
		await navigator.clipboard.writeText(matchState.shareGrid);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	// Feature-detected: the native share sheet (great on mobile — WhatsApp,
	// Twitter/X, etc.) isn't available on every browser, so the button that
	// triggers it is hidden rather than shown disabled. Copy-to-clipboard
	// above always works and stays as the universal fallback.
	const shareSupported = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

	async function shareResult() {
		if (!matchState.shareGrid) return;
		try {
			await navigator.share({
				title: '7Champ',
				text: matchState.shareGrid,
				url: window.location.origin
			});
		} catch (err) {
			// AbortError just means the player closed the share sheet — not an error.
			if (err instanceof Error && err.name !== 'AbortError') throw err;
		}
	}

	// Auto-play race events one at a time on a random interval (up to 6s) —
	// re-runs after every reveal since it reads revealedEventCount below.
	$effect(() => {
		const result = matchState.currentRaceResult;
		if (!result) return;
		const revealed = matchState.revealedEventCount;
		if (revealed >= result.events.length) return;

		const delay = 600 + Math.random() * 5400;
		const timer = setTimeout(() => matchState.revealNextEvent(), delay);
		return () => clearTimeout(timer);
	});

	// Grid Rivals: while waiting for the other joined players to finish
	// drafting, poll until the shared grid locks.
	$effect(() => {
		if (!matchState.awaitingLock) return;
		const timer = setInterval(() => matchState.checkLockStatus(), 3000);
		return () => clearInterval(timer);
	});
</script>

<Seo
	title="Playing"
	description="Your live 7Champ F1 mini-season draft and race in progress."
	noindex
/>

<main>
	{#if !matchState.grid}
		<p>No grid drawn yet. <a href={resolve('/')}>Go back and pick a mode</a>.</p>
	{:else if !matchState.lockedIn}
		{#if matchState.awaitingLock}
			<section class="waiting-lock card" in:fade={{ duration: 250 }}>
				<h1>Waiting for the lobby…</h1>
				<p>
					Your draft is submitted. Racing starts the moment everyone else in the challenge finishes
					theirs.
				</p>
				{#if matchState.challengePlayers.length > 0}
					<ul class="player-list">
						{#each matchState.challengePlayers as p (p.playerName)}
							<li>
								<span>{p.playerName}</span>
								<span class="pill" class:status-done={p.status === 'done'}>
									{p.status === 'done' ? 'Drafted' : 'Drafting…'}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{:else}
			<div class="statline card" class:budget-cap-active={matchState.budgetCapEnabled}>
				<span class="pill">{matchState.mode !== null ? MODE_NAMES[matchState.mode] : ''}</span>
				{#if matchState.budgetCapEnabled}
					<span class="pill budget-cap-pill">Budget Cap</span>
					<span
						>Budget
						{#key matchState.budgetRemaining}
							<strong class="budget-value" in:fly={{ y: -6, duration: 180 }}>
								{formatBudget(matchState.budgetRemaining)}
							</strong>
						{/key}
						/
						{formatBudget(matchState.startingBudgetForMatch)}</span
					>
				{/if}
				<span>Rerolls left <strong>{matchState.rerollsRemaining}</strong></span>
				{#if matchState.budgetCapEnabled && matchState.nextRerollCost !== null}
					<span>Next reroll costs {formatBudget(matchState.nextRerollCost)}</span>
				{/if}
			</div>

			{#if matchState.budgetCapEnabled}
				<div
					class="budget-meter"
					class:budget-meter-tight={budgetSeverity === 'tight'}
					class:budget-meter-critical={budgetSeverity === 'critical'}
					role="progressbar"
					aria-label="Budget remaining"
					aria-valuenow={Math.round(budgetPercent * 100)}
					aria-valuemin="0"
					aria-valuemax="100"
				>
					<div class="budget-meter-fill" style="width: {budgetPercent * 100}%"></div>
				</div>
				{#if budgetSeverity === 'critical'}
					<p class="budget-warning budget-warning-critical">
						Cash is tight — choose your next pick carefully.
					</p>
				{:else if budgetSeverity === 'tight'}
					<p class="budget-warning">Budget's getting tight — spend wisely from here.</p>
				{/if}
			{/if}

			{#if matchState.errorMessage}
				<p class="error">{matchState.errorMessage}</p>
			{/if}

			<h1>Draft</h1>

			{#if !matchState.revealScreenDismissed}
				{#if matchState.mode === 2}
					<EngineChassisDiagram
						driverRevealed={matchState.revealStep > 0}
						engineRevealed={matchState.revealStep > 1}
						chassisRevealed={matchState.revealComplete}
						installingPart={shufflingSquareIndex === 0
							? 'driver'
							: shufflingSquareIndex === 1
								? 'engine'
								: shufflingSquareIndex === 2
									? 'chassis'
									: null}
					>
						{#snippet driverCard()}
							{#if shufflingSquareIndex === 0}
								<span class="mystery shuffling-glyph">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{:else if matchState.revealStep > 0}
								<div class="part-info" in:fly={{ y: 10, duration: 250 }}>
									<strong>{formatDriverName(matchState.playerSlots[0].driver)}</strong>
									<span
										><NationalityFlag nationality={matchState.playerSlots[0].driver.nationality} /> ·
										{matchState.playerSlots[0].driver.sourceYear}</span
									>
									<RatingBadge value={matchState.playerSlots[0].driverRating} />
									{#if matchState.budgetCapEnabled}
										<span class="cost-tag"
											>{formatBudget(costFromRating(matchState.playerSlots[0].driverRating))}</span
										>
									{/if}
								</div>
							{:else}
								<span class="mystery">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{/if}
						{/snippet}
						{#snippet engineCard()}
							{#if shufflingSquareIndex === 1}
								<span class="mystery shuffling-glyph">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{:else if matchState.revealStep > 1}
								<div class="part-info" in:fly={{ y: 10, duration: 250 }}>
									<strong>{matchState.playerSlots[0].car.engine?.name}</strong>
									<span>Engine · {matchState.playerSlots[0].car.engine?.sourceYear}</span>
									<RatingBadge value={matchState.playerSlots[0].car.engine?.score ?? 0} />
									{#if matchState.budgetCapEnabled}
										<span class="cost-tag"
											>{formatBudget(
												costFromRating(matchState.playerSlots[0].car.engine?.score ?? 0)
											)}</span
										>
									{/if}
								</div>
							{:else}
								<span class="mystery">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{/if}
						{/snippet}
						{#snippet chassisCard()}
							{#if shufflingSquareIndex === 2}
								<span class="mystery shuffling-glyph">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{:else if matchState.revealComplete}
								<div class="part-info" in:fly={{ y: 10, duration: 250 }}>
									<strong>{matchState.playerSlots[0].car.chassis?.name}</strong>
									<span>Chassis · {matchState.playerSlots[0].car.chassis?.sourceYear}</span>
									<RatingBadge value={matchState.playerSlots[0].car.chassis?.score ?? 0} />
									{#if matchState.budgetCapEnabled}
										<span class="cost-tag"
											>{formatBudget(
												costFromRating(matchState.playerSlots[0].car.chassis?.score ?? 0)
											)}</span
										>
									{/if}
									{#if matchState.playerSlots[0].extremeMismatch}
										<ExtremeMismatchBadge />
									{/if}
								</div>
							{:else}
								<span class="mystery">
									<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
								</span>
							{/if}
						{/snippet}
					</EngineChassisDiagram>
				{:else}
					<div class="reveal-board">
						<div class="reveal-row">
							{#each matchState.playerSlots as slot, i (slot.slotIndex)}
								<div
									class="reveal-square"
									class:revealed={matchState.revealStep > i}
									class:shuffling={shufflingSquareIndex === i}
								>
									{#if shufflingSquareIndex === i}
										<span class="mystery shuffling-glyph">
											<PixelArt
												rows={CARD_BACK_ROWS}
												palette={CARD_BACK_PALETTE}
												cell={3}
												label=""
											/>
										</span>
									{:else if matchState.revealStep > i}
										<div in:fly={{ y: 10, duration: 250 }}>
											<strong>{formatDriverName(slot.driver)}</strong>
											<span
												><NationalityFlag nationality={slot.driver.nationality} /> · {slot.driver
													.sourceYear}</span
											>
											<RatingBadge value={slot.driverRating} />
											{#if matchState.budgetCapEnabled}
												<span class="cost-tag"
													>{formatBudget(costFromRating(slot.driverRating))}</span
												>
											{/if}
										</div>
									{:else}
										<span class="mystery">
											<PixelArt
												rows={CARD_BACK_ROWS}
												palette={CARD_BACK_PALETTE}
												cell={3}
												label=""
											/>
										</span>
									{/if}
								</div>
							{/each}
						</div>
						<div class="reveal-row car-row">
							<div
								class="reveal-square"
								class:revealed={matchState.revealComplete}
								class:shuffling={shufflingSquareIndex === matchState.playerSlots.length}
							>
								{#if shufflingSquareIndex === matchState.playerSlots.length}
									<span class="mystery shuffling-glyph">
										<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
									</span>
								{:else if matchState.revealComplete}
									<div in:fly={{ y: 10, duration: 250 }}>
										<strong>{matchState.playerSlots[0].car.name}</strong>
										<span>{matchState.playerSlots[0].car.sourceYear}</span>
										<RatingBadge value={matchState.playerSlots[0].carRating} />
									</div>
								{:else}
									<span class="mystery">
										<PixelArt rows={CARD_BACK_ROWS} palette={CARD_BACK_PALETTE} cell={3} label="" />
									</span>
								{/if}
							</div>
						</div>
					</div>
				{/if}

				<div class="actions">
					{#if !matchState.revealComplete}
						<button class="btn" onclick={drawNext} disabled={shufflingSquareIndex !== null}>
							{nextRevealLabel()}
						</button>
						{#if matchState.currentRevealTarget !== null}
							<button
								class="btn btn-secondary"
								onclick={rerollCurrentCard}
								disabled={!matchState.canReroll ||
									matchState.loading ||
									shufflingSquareIndex !== null}
							>
								Reroll{matchState.budgetCapEnabled && matchState.nextRerollCost !== null
									? ` (${formatBudget(matchState.nextRerollCost)})`
									: ''}
							</button>
						{/if}
					{:else}
						<button class="btn" onclick={() => matchState.dismissRevealScreen()}
							>View Full Grid</button
						>
					{/if}
				</div>
			{:else}
				<div class="table-scroll">
					<table>
						<thead>
							<tr>
								<th
									><span class="th-icon"
										><PixelArt
											rows={HELMET_ROWS}
											palette={HELMET_PALETTE}
											cell={2}
											label=""
										/>Driver</span
									></th
								>
								<th
									><span class="th-icon"
										><PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={1.4} label="" />Car</span
									></th
								>
								<th>Driver R.</th>
								<th>Car R.</th>
								<th>Final</th>
								{#if matchState.budgetCapEnabled}
									<th>Cost</th>
								{/if}
							</tr>
						</thead>
						<tbody>
							{#each matchState.grid as slot, i (i)}
								<tr class:player={slot.isPlayerPick}>
									<td>
										{formatDriverName(slot.driver)} (<NationalityFlag
											nationality={slot.driver.nationality}
										/>
										{slot.driver.sourceYear})
										{#if slot.isHypothetical}<span class="tag">Hypothetical</span>{/if}
									</td>
									<td>
										{formatCarName(slot.car)}
										{#if slot.car.engine && slot.car.chassis}
											<div class="car-breakdown">
												Engine: {slot.car.engine.name} ({slot.car.engine.sourceYear}) · {slot.car
													.engine.score}<br />
												Chassis: {slot.car.chassis.name} ({slot.car.chassis.sourceYear}) · {slot.car
													.chassis.score}
											</div>
											{#if slot.extremeMismatch}<ExtremeMismatchBadge />{/if}
										{/if}
									</td>
									<td>{slot.driverRating}</td>
									<td>{slot.carRating}</td>
									<td>{slot.finalRating}</td>
									{#if matchState.budgetCapEnabled}
										<td>{slot.isPlayerPick ? formatBudget(slot.cost) : '—'}</td>
									{/if}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>

				<button class="btn" onclick={lockInOrSubmit} disabled={matchState.loading}>
					{matchState.challengeId ? 'Submit Draft' : 'Lock In Grid'}
				</button>
			{/if}
		{/if}
	{:else if matchState.seasonComplete}
		<section class="race" in:fade={{ duration: 250 }}>
			<h1>Mini-season complete!</h1>

			<div class="summary">
				<span class="pill">
					Drivers P{matchState.bestDriverPosition}
					{#if matchState.bestDriverPosition === 1}
						<PixelArt rows={TROPHY_ROWS} palette={TROPHY_PALETTE} cell={1.3} label="Champion" />
					{/if}
				</span>
				<span class="pill">
					Constructors P{matchState.bestConstructorPosition}
					{#if matchState.bestConstructorPosition === 1}
						<PixelArt rows={TROPHY_ROWS} palette={TROPHY_PALETTE} cell={1.3} label="Champion" />
					{/if}
				</span>
			</div>

			{#if matchState.challengeId && matchState.rivalsResults.length > 1}
				<div class="rivals-results">
					<h3>Grid Rivals</h3>
					<div class="table-scroll">
						<table>
							<thead>
								<tr>
									<th>#</th>
									<th>Player</th>
									<th>Drivers</th>
									<th>Constructors</th>
								</tr>
							</thead>
							<tbody>
								{#each matchState.rivalsResults as result, i (result.playerName)}
									<tr class:player={result.isYou}>
										<td>{i + 1}</td>
										<td>
											<span class="standing-name">
												{#if i === 0}
													<PixelArt
														rows={TROPHY_ROWS}
														palette={TROPHY_PALETTE}
														cell={1.3}
														label="Winner"
													/>
												{/if}
												{result.isYou ? 'You' : result.playerName}
											</span>
										</td>
										<td>P{result.bestDriverPosition ?? '—'}</td>
										<td>P{result.bestConstructorPosition ?? '—'}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			{/if}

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
								{#each matchState.driverStandingsSorted as entry, i (entry.slotIndex)}
									{@const isPlayer = matchState.playerSlotIndices.includes(entry.slotIndex)}
									<tr class:player={isPlayer}>
										<td>{i + 1}</td>
										<td
											><span class="standing-name">
												{#if isPlayer}
													<PixelArt
														rows={HELMET_ROWS}
														palette={HELMET_PALETTE}
														cell={1.3}
														label=""
													/>
												{/if}
												{labelForSlotIndex(entry.slotIndex)} (<NationalityFlag
													nationality={nationalityForSlotIndex(entry.slotIndex)}
												/>)
												{#if ownerForSlotIndex(entry.slotIndex)}
													<span class="owner-tag">{ownerForSlotIndex(entry.slotIndex)}</span>
												{/if}
											</span></td
										>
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
								{#each matchState.constructorStandingsSorted as entry, i (entry.key)}
									{@const isPlayer = entry.slotIndices.some((idx) =>
										matchState.playerSlotIndices.includes(idx)
									)}
									<tr class:player={isPlayer}>
										<td>{i + 1}</td>
										<td
											><span class="standing-name">
												{#if isPlayer}
													<PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={1.3} label="" />
												{/if}
												{carLabelForStanding(entry.slotIndices)}
												{#if ownersForSlotIndices(entry.slotIndices).length > 0}
													<span class="owner-tag"
														>{ownersForSlotIndices(entry.slotIndices).join(', ')}</span
													>
												{/if}
											</span></td
										>
										<td>{entry.points}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			{#if matchState.shareGrid}
				<div class="share card">
					<pre>{matchState.shareGrid}</pre>
					<div class="share-actions">
						{#if shareSupported}
							<button class="btn" onclick={shareResult}>Share result</button>
						{/if}
						<button class="btn btn-secondary" onclick={copyShareGrid}>
							{copied ? 'Copied!' : 'Copy result'}
						</button>
					</div>
				</div>
			{/if}

			{#if matchHistoryState.entries.length === 1}
				<LoginNudge
					storageKey="loginNudgeFirstMatch"
					message="Sign in to save your Match History, Sticker Album, and achievements to your account."
					redirectTo={resolve('/history')}
				/>
			{/if}

			<div class="post-season-ctas">
				<a class="btn" href={resolve('/')}>Draw New Grid</a>
				<a class="btn btn-secondary" href={resolve('/album')}>
					View Your Stickers{matchState.newStickerCount > 0
						? ` (+${matchState.newStickerCount} new)`
						: ''}
				</a>
				{#if matchState.mode !== null && !matchState.challengeId}
					<a
						class="btn btn-secondary"
						href="{resolve(
							'/rivals'
						)}?mode={matchState.mode}&budgetCap={matchState.budgetCapEnabled}"
					>
						Challenge Friends With This Result
					</a>
				{/if}
			</div>
		</section>
	{:else if matchState.currentTrack}
		{#key matchState.raceIndex}
			<section class="race" in:fade={{ duration: 250 }}>
				<p class="pill">Race {matchState.raceIndex + 1} / {MINI_SEASON_RACE_COUNT}</p>
				<h1>{matchState.currentTrack.name} ({matchState.currentTrack.country})</h1>

				{#if !showLightsOut && !matchState.currentRaceResult}
					<TrackDiagram
						layoutPath={matchState.currentTrack.layoutPath}
						layoutFill={matchState.currentTrack.layoutFill}
					/>
					<div class="track-stats">
						<span>Aero Load <strong>{formatLevel(matchState.currentTrack.aeroLoad)}</strong></span>
						<span
							>Tire Wear <strong>{statLevel(matchState.currentTrack.tireDegradation)}</strong></span
						>
					</div>
				{/if}

				{#if !matchState.currentRaceResult}
					{#if showLightsOut}
						<LightsOut onDone={handleLightsOutDone} />
					{:else}
						<button class="btn" onclick={() => (showLightsOut = true)}>Start Race</button>
					{/if}
				{:else if !matchState.raceEventsFullyRevealed}
					<RaceLoader />
					<ul class="events">
						{#each matchState.currentRaceResult.events.slice(0, matchState.revealedEventCount) as event, i (i)}
							<li class={eventClass(event)} in:fly={{ y: 8, duration: 200 }}>{event.message}</li>
						{/each}
					</ul>
					<div class="actions">
						<button class="btn btn-secondary" onclick={() => matchState.revealAllEvents()}>
							Skip to results
						</button>
					</div>
				{:else}
					<button
						class="events-toggle"
						onclick={() => (eventsExpanded = !eventsExpanded)}
						aria-expanded={eventsExpanded}
					>
						<span class="chevron" class:open={eventsExpanded}>▸</span>
						{matchState.currentRaceResult.events.length} race events
					</button>
					{#if eventsExpanded}
						<ul class="events" transition:slide={{ duration: 200 }}>
							{#each matchState.currentRaceResult.events as event, i (i)}
								<li class={eventClass(event)}>{event.message}</li>
							{/each}
						</ul>
					{/if}

					<div class="table-scroll">
						<table>
							<thead>
								<tr>
									<th>Pos</th>
									<th>Driver</th>
									<th>Status</th>
									<th>Points</th>
								</tr>
							</thead>
							<tbody>
								{#each matchState.currentRaceResult.classification as entry (entry.slotIndex)}
									<tr class:player={matchState.playerSlotIndices.includes(entry.slotIndex)}>
										<td
											><span class="pos-cell"
												>{entry.finishPosition}
												{#if entry.finishPosition <= 3}
													<PixelArt
														rows={TROPHY_ROWS}
														palette={medalPalette(entry.finishPosition)}
														cell={1.3}
														label=""
													/>
												{/if}</span
											></td
										>
										<td class="driver-cell"
											>{labelForSlotIndex(entry.slotIndex)} (<NationalityFlag
												nationality={nationalityForSlotIndex(entry.slotIndex)}
											/>){#if ownerForSlotIndex(entry.slotIndex)}
												<span class="owner-tag">{ownerForSlotIndex(entry.slotIndex)}</span>
											{/if}</td
										>
										<td class:dnf={entry.dnf}>{entry.dnf ? 'DNF' : 'Finished'}</td>
										<td class="points-cell">{matchState.currentRacePoints[entry.slotIndex] ?? 0}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<button class="btn" onclick={goToNextRace}>
						{matchState.isLastRace ? 'Finish Season' : 'Next Race'}
					</button>
				{/if}
			</section>
		{/key}
	{/if}
</main>

{#if matchState.loading && matchState.challengeId && matchState.revealScreenDismissed}
	<LoadingOverlay message="Submitting your draft…" />
{/if}

<style>
	main {
		max-width: 60rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.statline {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		flex-wrap: wrap;
		margin-bottom: 1.25rem;
		color: var(--text-dim);
		transition: border-color 0.2s ease;
	}

	.statline strong {
		color: var(--text);
	}

	/* Budget Cap is a harder, deliberately-chosen ruleset — the draft screen
	   should feel visibly different the whole time it's active, not just show
	   a smaller number the player might not even notice. */
	.statline.budget-cap-active {
		border-color: var(--accent);
		animation: budget-cap-pulse 2.2s ease-in-out infinite;
	}

	.budget-cap-pill {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-text);
	}

	.budget-cap-active .budget-value {
		color: var(--accent-hover);
	}

	@keyframes budget-cap-pulse {
		0%,
		100% {
			box-shadow: 0 0 0 1px var(--accent);
		}
		50% {
			box-shadow:
				0 0 0 1px var(--accent),
				0 0 20px color-mix(in srgb, var(--accent) 55%, transparent);
		}
	}

	/* Visual weight of the remaining budget — green while there's plenty of
	   room, sliding to yellow then a flashing red as it runs out, so spending
	   too much on early picks reads as a real, felt mistake instead of just a
	   smaller number in a corner. */
	.budget-meter {
		height: 0.5rem;
		border-radius: 999px;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		overflow: hidden;
		margin: -0.6rem 0 0.75rem;
	}

	.budget-meter-fill {
		height: 100%;
		background: var(--success);
		transition:
			width 0.35s ease,
			background-color 0.35s ease;
	}

	.budget-meter-tight .budget-meter-fill {
		background: var(--warning);
	}

	.budget-meter-critical .budget-meter-fill {
		background: var(--accent);
		animation: budget-meter-flash 1.1s ease-in-out infinite;
	}

	@keyframes budget-meter-flash {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.5;
		}
	}

	.budget-warning {
		margin: -0.35rem 0 1.25rem;
		font-size: 0.82rem;
		font-weight: 700;
		color: var(--warning);
	}

	.budget-warning-critical {
		color: var(--accent-hover);
	}

	table {
		margin-bottom: 1.25rem;
	}

	.th-icon {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.tag {
		font-size: 0.75rem;
		margin-left: 0.4rem;
		color: var(--warning);
	}

	.car-breakdown {
		margin-top: 0.2rem;
		font-size: 0.75rem;
		color: var(--text-dim);
	}

	.error {
		color: var(--accent);
	}

	.race h1 {
		margin-bottom: 0.75rem;
	}

	.track-stats {
		display: flex;
		justify-content: center;
		gap: 1.25rem;
		margin: 1rem 0 1.5rem;
		color: var(--text-dim);
		font-size: 0.85rem;
	}

	.track-stats span:not(:first-child) {
		border-left: 1px solid var(--border);
		padding-left: 1.25rem;
	}

	.track-stats strong {
		color: var(--warning);
	}

	.events {
		list-style: none;
		padding: 0;
		margin: 0 0 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.events li {
		background: var(--bg-elevated);
		border-left: 3px solid var(--accent);
		padding: 0.5rem 0.75rem;
		border-radius: 0.25rem;
	}

	.events li.event-good {
		position: relative;
		overflow: hidden;
		border-left-color: var(--warning);
	}

	.events li.event-good::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			100deg,
			transparent 0%,
			color-mix(in srgb, var(--warning) 35%, transparent) 50%,
			transparent 100%
		);
		transform: translateX(-120%);
		animation: speed-sweep 0.6s ease-out;
	}

	.events li.event-bad {
		border-left-color: var(--accent-hover);
		animation: impact-shake 0.4s ease-out;
	}

	@keyframes speed-sweep {
		to {
			transform: translateX(120%);
		}
	}

	@keyframes impact-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		20% {
			transform: translateX(-5px);
		}
		40% {
			transform: translateX(4px);
		}
		60% {
			transform: translateX(-3px);
		}
		80% {
			transform: translateX(2px);
		}
	}

	.events-toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		background: none;
		border: none;
		color: var(--text-dim);
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
		padding: 0.25rem 0;
		margin-bottom: 0.75rem;
	}

	.events-toggle:hover {
		color: var(--text);
	}

	.chevron {
		display: inline-block;
		transition: transform 0.2s ease;
	}

	.chevron.open {
		transform: rotate(90deg);
	}

	.pos-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
	}

	.driver-cell {
		font-weight: 700;
	}

	tr.player .driver-cell {
		color: var(--accent);
	}

	.standing-name {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-weight: 700;
	}

	tr.player .standing-name {
		color: var(--accent);
	}

	.points-cell {
		font-weight: 700;
		color: var(--warning);
	}

	.actions {
		display: flex;
		gap: 0.75rem;
	}

	.summary {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}

	.rivals-results {
		margin-bottom: 1.5rem;
	}

	.scoreboards {
		display: flex;
		gap: 2rem;
		flex-wrap: wrap;
		margin-bottom: 1.5rem;
	}

	.scoreboards > div {
		flex: 1;
		min-width: 16rem;
	}

	.share {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.share pre {
		background: var(--bg-elevated-2);
		padding: 0.75rem 1rem;
		border-radius: 0.4rem;
		white-space: pre-wrap;
		margin: 0;
		flex: 1;
	}

	.share-actions {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.post-season-ctas {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1.25rem;
	}

	.post-season-ctas a {
		text-decoration: none;
	}

	.waiting-lock h1 {
		margin-bottom: 0.5rem;
	}

	.waiting-lock p {
		color: var(--text-dim);
		margin: 0 0 1.25rem;
	}

	.player-list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.player-list li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.6rem 0.9rem;
	}

	.player-list .pill {
		color: var(--warning);
	}

	.player-list .pill.status-done {
		color: var(--accent-hover);
		border-color: var(--accent);
	}

	.owner-tag {
		display: inline-block;
		margin-left: 0.35rem;
		font-size: 0.75rem;
		color: var(--text-dim);
	}

	.cost-tag {
		display: block;
		margin-top: 0.15rem;
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--warning);
	}

	tr.player .owner-tag {
		color: var(--accent-hover);
	}

	td.dnf {
		color: var(--accent);
	}

	.reveal-board {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
		margin: 2rem 0;
	}

	.reveal-row {
		display: flex;
		gap: 1.5rem;
		justify-content: center;
	}

	.reveal-square {
		width: 11rem;
		height: 11rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		text-align: center;
		background: var(--bg-elevated);
		border: 2px dashed var(--border);
		border-radius: var(--radius);
		padding: 0.75rem;
		transition:
			border-color 0.2s ease,
			background 0.2s ease;
	}

	.reveal-square.revealed {
		border-style: solid;
		border-color: var(--accent);
		background: var(--bg-elevated-2);
	}

	.mystery {
		font-size: 3rem;
		font-weight: 900;
		color: var(--text-dim);
	}

	.reveal-square strong,
	.part-info strong {
		font-size: 1rem;
	}

	.reveal-square span,
	.part-info span {
		display: block;
		color: var(--text-dim);
		font-size: 0.85rem;
	}

	.reveal-square.shuffling {
		border-style: solid;
		border-color: var(--warning);
	}

	.shuffling-glyph {
		display: inline-block;
		animation: shuffle-shake 0.35s ease-in-out infinite;
		color: var(--warning);
	}

	@keyframes shuffle-shake {
		0%,
		100% {
			transform: rotate(0deg) translateX(0);
		}
		20% {
			transform: rotate(-10deg) translateX(-5px);
		}
		40% {
			transform: rotate(8deg) translateX(4px);
		}
		60% {
			transform: rotate(-6deg) translateX(-3px);
		}
		80% {
			transform: rotate(5deg) translateX(2px);
		}
	}
</style>
