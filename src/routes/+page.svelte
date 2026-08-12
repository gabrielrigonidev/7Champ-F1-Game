<script lang="ts">
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { matchState } from '$lib/state/matchState.svelte';
	import { matchHistoryState } from '$lib/state/matchHistoryState.svelte';
	import { stickerAlbumState } from '$lib/state/stickerAlbumState.svelte';
	import { MODE_NAMES } from '$lib/format';
	import { BUDGET_CAP_TOTAL_BUDGET } from '$lib/ratingEngine/rerollCostCurve';
	import LoadingOverlay from '$lib/components/LoadingOverlay.svelte';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import {
		CAR_PALETTE,
		CAR_ROWS,
		DUEL_PALETTE,
		DUEL_ROWS,
		FLAG_PALETTE,
		FLAG_ROWS,
		FRANKENSTEIN_PALETTE,
		FRANKENSTEIN_ROWS,
		HELMET_PALETTE,
		HELMET_ROWS,
		TROPHY_PALETTE,
		TROPHY_ROWS
	} from '$lib/pixelArt';

	const modeOptions = [
		{
			mode: 1 as const,
			title: MODE_NAMES[1],
			desc: '2 drivers, 1 shared car. Pure skill comparison.',
			icon: DUEL_ROWS,
			palette: DUEL_PALETTE,
			iconCell: 2.4
		},
		{
			mode: 2 as const,
			title: MODE_NAMES[2],
			desc: '1 driver + a car built from a mismatched engine and chassis.',
			icon: FRANKENSTEIN_ROWS,
			palette: FRANKENSTEIN_PALETTE,
			iconCell: 3.2
		}
	];

	const pitchPoints = [
		{
			text: '1950 to today — every driver, every era.',
			icon: HELMET_ROWS,
			palette: HELMET_PALETTE
		},
		{
			text: 'Draft blind. Budget and rerolls do the rest.',
			icon: FLAG_ROWS,
			palette: FLAG_PALETTE
		},
		{ text: '5 races. Two titles up for grabs.', icon: TROPHY_ROWS, palette: TROPHY_PALETTE }
	];

	const howItWorksSteps = [
		'Pick Skill Duel or Frankenstein Car.',
		'Draw your grid blind — budget and up to 3 rerolls decide who you keep.',
		'Lock in and race a 5-round mini-season.',
		"Chase the Drivers' or Constructors' title to win."
	];

	let showHowItWorks = $state(false);
	let budgetCapEnabled = $state(false);

	const hasHistory = $derived(matchHistoryState.entries.length > 0);
	const bestEverDriverPosition = $derived(
		matchHistoryState.entries.reduce<number | null>((best, e) => {
			if (e.bestDriverPosition === null) return best;
			return best === null ? e.bestDriverPosition : Math.min(best, e.bestDriverPosition);
		}, null)
	);
	const totalStickers = $derived(Object.keys(stickerAlbumState.stickers).length);

	async function pickMode(mode: 1 | 2) {
		await matchState.startDraft(mode, budgetCapEnabled);
		if (matchState.grid) {
			goto(resolve('/play'));
		}
	}
</script>

<main>
	<section class="hero">
		<p class="pill">1950 — Present · Full Historical Grid</p>
		<h1>
			Build your dream grid.<br />
			<span class="accent">Find out who wins.</span>
		</h1>
		<p class="subtitle">
			Draw drivers from any era, build your grid blind, and race a 5-round mini-season to prove
			who's the real champion.
		</p>
		<div class="cta-row">
			<button class="btn btn-lg" onclick={() => pickMode(1)} disabled={matchState.loading}>
				Draw My Grid
			</button>
			<button
				class="btn btn-secondary btn-lg"
				onclick={() => (showHowItWorks = !showHowItWorks)}
				aria-expanded={showHowItWorks}
			>
				How It Works
			</button>
		</div>

		{#if hasHistory}
			<p class="recap">
				{#if bestEverDriverPosition !== null}
					Best finish yet: <strong>P{bestEverDriverPosition}</strong> in the Drivers' standings.
				{/if}
				<strong>{totalStickers}</strong> sticker{totalStickers === 1 ? '' : 's'} collected so far.
				<a href={resolve('/history')}>View History</a> · <a href={resolve('/album')}>View Album</a>
			</p>
		{/if}

		{#if showHowItWorks}
			<ol class="how-it-works card" in:fly={{ y: -8, duration: 200 }}>
				{#each howItWorksSteps as step, i (step)}
					<li><span class="step-number">{i + 1}</span>{step}</li>
				{/each}
			</ol>
		{/if}
	</section>

	<div class="features">
		{#each pitchPoints as point, i (point.text)}
			<div class="feature-item" in:fly={{ y: 8, duration: 250, delay: i * 80 }}>
				<PixelArt rows={point.icon} palette={point.palette} cell={2.5} label="" />
				<p>{point.text}</p>
			</div>
		{/each}
	</div>

	<section class="mode-select">
		<h2>Pick your mode</h2>

		<button
			type="button"
			class="budget-cap-toggle"
			class:active={budgetCapEnabled}
			onclick={() => (budgetCapEnabled = !budgetCapEnabled)}
			aria-pressed={budgetCapEnabled}
		>
			<span class="switch-track"><span class="switch-knob"></span></span>
			<span class="toggle-copy">
				<strong>Budget Cap {budgetCapEnabled ? 'On' : 'Off'}</strong>
				<span>
					{#if budgetCapEnabled}
						A real <strong>${BUDGET_CAP_TOTAL_BUDGET}M</strong> cost cap — hiring drivers and cars costs
						real money now, out of the same pot that pays for rerolls. Legendary picks (90+) cost disproportionately
						more.
					{:else}
						Optional harder ruleset — adds a real ${BUDGET_CAP_TOTAL_BUDGET}M cost cap covering both
						your picks and your rerolls.
					{/if}
				</span>
			</span>
		</button>

		<div class="modes">
			{#each modeOptions as opt, i (opt.mode)}
				<button
					class="mode-card"
					in:fly={{ y: 8, duration: 250, delay: i * 80 }}
					onclick={() => pickMode(opt.mode)}
					disabled={matchState.loading}
				>
					<PixelArt rows={opt.icon} palette={opt.palette} cell={opt.iconCell} label="" />
					<div class="mode-copy">
						<strong>{opt.title}</strong>
						<span>{opt.desc}</span>
					</div>
				</button>
			{/each}

			<a
				class="mode-card rivals-card"
				href={resolve('/rivals')}
				in:fly={{ y: 8, duration: 250, delay: modeOptions.length * 80 }}
			>
				<span class="new-badge">New</span>
				<PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={1.7} label="" />
				<div class="mode-copy">
					<strong>Grid Rivals</strong>
					<span>Challenge up to 2 friends on one shared grid — same draw, same race.</span>
				</div>
			</a>
		</div>

		{#if matchState.errorMessage}
			<p class="error">{matchState.errorMessage}</p>
		{/if}
	</section>
</main>

{#if matchState.loading}
	<LoadingOverlay message="Drawing your grid…" />
{/if}

<style>
	main {
		max-width: 44rem;
		margin: 0 auto;
		padding: 3rem 1.5rem;
	}

	.hero {
		text-align: center;
		margin-bottom: 2.5rem;
	}

	.hero .pill {
		margin-bottom: 1.25rem;
	}

	.hero h1 {
		font-size: 2.6rem;
		line-height: 1.15;
		margin-bottom: 1rem;
	}

	.hero h1 .accent {
		color: var(--accent);
	}

	.subtitle {
		color: var(--text-dim);
		max-width: 34rem;
		margin: 0 auto 1.75rem;
	}

	.cta-row {
		display: flex;
		justify-content: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.recap {
		margin-top: 0.6rem;
		color: var(--text-dim);
		font-size: 0.88rem;
	}

	.recap strong {
		color: var(--warning);
	}

	.btn-lg {
		font-size: 1.05rem;
		padding: 0.8rem 1.6rem;
	}

	.how-it-works {
		list-style: none;
		text-align: left;
		max-width: 26rem;
		margin: 1.5rem auto 0;
		padding: 1rem 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}

	.how-it-works li {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		color: var(--text-dim);
		font-size: 0.9rem;
	}

	.step-number {
		flex-shrink: 0;
		width: 1.4rem;
		height: 1.4rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: var(--bg-elevated-2);
		color: var(--warning);
		font-size: 0.75rem;
		font-weight: 700;
	}

	.features {
		display: flex;
		justify-content: center;
		text-align: center;
		gap: 1.5rem;
		margin-bottom: 2.75rem;
		padding-top: 1.75rem;
		border-top: 1px solid var(--border);
	}

	.feature-item {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
		padding: 0 0.5rem;
	}

	.feature-item:not(:first-child) {
		border-left: 1px solid var(--border);
	}

	.feature-item p {
		margin: 0;
		color: var(--text-dim);
		font-size: 0.85rem;
		line-height: 1.4;
	}

	.mode-select h2 {
		font-size: 1.1rem;
		margin-bottom: 0.75rem;
	}

	.budget-cap-toggle {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		width: 100%;
		text-align: left;
		font-family: inherit;
		color: var(--text);
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.9rem 1.1rem;
		margin-bottom: 1rem;
		cursor: pointer;
		transition: border-color 0.15s ease;
	}

	.budget-cap-toggle:hover {
		border-color: var(--text-dim);
	}

	.budget-cap-toggle.active {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 8%, var(--bg-elevated));
	}

	.switch-track {
		flex-shrink: 0;
		position: relative;
		width: 2.6rem;
		height: 1.5rem;
		border-radius: 999px;
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		transition: background 0.15s ease;
	}

	.budget-cap-toggle.active .switch-track {
		background: var(--accent);
		border-color: var(--accent);
	}

	.switch-knob {
		position: absolute;
		top: 0.14rem;
		left: 0.14rem;
		width: 1.1rem;
		height: 1.1rem;
		border-radius: 50%;
		background: var(--text);
		transition: transform 0.15s ease;
	}

	.budget-cap-toggle.active .switch-knob {
		transform: translateX(1.1rem);
		background: var(--accent-text);
	}

	.toggle-copy {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.toggle-copy span {
		color: var(--text-dim);
		font-size: 0.85rem;
		line-height: 1.4;
	}

	.budget-cap-toggle.active .toggle-copy strong {
		color: var(--accent-hover);
	}

	.modes {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.mode-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		text-align: left;
		font-family: inherit;
		color: var(--text);
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.1rem 1.3rem;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			transform 0.15s ease;
	}

	.mode-card:hover:not(:disabled) {
		border-color: var(--accent);
		transform: translateX(4px);
	}

	.mode-card:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.rivals-card {
		position: relative;
		text-decoration: none;
		border-color: var(--accent);
		background: linear-gradient(
			135deg,
			color-mix(in srgb, var(--accent) 16%, var(--bg-elevated)),
			var(--bg-elevated)
		);
		box-shadow: 0 0 0 1px var(--accent);
		animation: rivals-glow 2.4s ease-in-out infinite;
	}

	.rivals-card:hover {
		border-color: var(--accent-hover);
		transform: translateX(4px);
	}

	@keyframes rivals-glow {
		0%,
		100% {
			box-shadow: 0 0 0 1px var(--accent);
		}
		50% {
			box-shadow:
				0 0 0 1px var(--accent),
				0 0 18px 2px color-mix(in srgb, var(--accent) 55%, transparent);
		}
	}

	.new-badge {
		position: absolute;
		top: -0.6rem;
		right: 1rem;
		background: var(--accent);
		color: var(--accent-text);
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 0.22rem 0.55rem;
		border-radius: 999px;
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
	}

	.mode-copy {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.mode-card strong {
		font-size: 1.05rem;
	}

	.mode-card span {
		color: var(--text-dim);
		font-size: 0.9rem;
	}

	.error {
		margin-top: 1rem;
		color: var(--accent);
	}
</style>
