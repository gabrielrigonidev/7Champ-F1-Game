<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { MODE_NAMES } from '$lib/format';
	import { BUDGET_CAP_TOTAL_BUDGET } from '$lib/ratingEngine/rerollCostCurve';
	import LoadingOverlay from '$lib/components/LoadingOverlay.svelte';
	import PixelArt from '$lib/components/PixelArt.svelte';
	import Seo from '$lib/components/Seo.svelte';
	import { DUEL_PALETTE, DUEL_ROWS, GARAGE_BUILD_PALETTE, GARAGE_BUILD_ROWS } from '$lib/pixelArt';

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
			icon: GARAGE_BUILD_ROWS,
			palette: GARAGE_BUILD_PALETTE,
			iconCell: 3.2
		}
	];

	// Prefilled (not locked) when arriving from a just-finished season's
	// "Challenge Friends" link — the player can still freely toggle it.
	let budgetCapEnabled = $state(page.url.searchParams.get('budgetCap') === 'true');
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);

	const prefillMode = $derived.by(() => {
		const raw = page.url.searchParams.get('mode');
		return raw === '1' || raw === '2' ? (Number(raw) as 1 | 2) : null;
	});

	async function createChallenge(mode: 1 | 2) {
		loading = true;
		errorMessage = null;
		try {
			const res = await fetch('/api/rivals', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ mode, budgetCap: budgetCapEnabled })
			});
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(body?.message ?? `Failed to create challenge: ${res.status}`);
			}
			const challenge = (await res.json()) as { id: string };
			goto(resolve(`/rivals/${challenge.id}`));
		} catch (err) {
			errorMessage = err instanceof Error ? err.message : 'Failed to create challenge';
		} finally {
			loading = false;
		}
	}
</script>

<Seo
	title="Grid Rivals — Challenge Friends"
	description="Challenge up to 2 friends to the same blind F1 draft on one shared grid — same draw, same race, one winner."
/>

<main>
	<h1>Grid Rivals</h1>
	<p class="subtitle">
		Create a link and send it to up to 2 friends. Everyone drafts blind into one shared 20-car grid,
		then races the same single mini-season together — 1 attempt each, see who comes out on top.
	</p>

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
					A real <strong>${BUDGET_CAP_TOTAL_BUDGET}M</strong> cost cap, covering picks and rerolls. Applies
					to everyone who joins this challenge.
				{:else}
					Optional harder ruleset for this challenge — adds a real ${BUDGET_CAP_TOTAL_BUDGET}M cost
					cap for everyone who joins.
				{/if}
			</span>
		</span>
	</button>

	{#if prefillMode !== null}
		<p class="prefill-hint">
			Picking up where you left off — <strong>{MODE_NAMES[prefillMode]}</strong> is highlighted below.
		</p>
	{/if}

	<div class="modes">
		{#each modeOptions as opt (opt.mode)}
			<button
				class="mode-card"
				class:prefilled={opt.mode === prefillMode}
				onclick={() => createChallenge(opt.mode)}
				disabled={loading}
			>
				<PixelArt rows={opt.icon} palette={opt.palette} cell={opt.iconCell} label="" />
				<div class="mode-copy">
					<strong>{opt.title}</strong>
					<span>{opt.desc}</span>
				</div>
			</button>
		{/each}
	</div>

	{#if errorMessage}
		<p class="error">{errorMessage}</p>
	{/if}
</main>

{#if loading}
	<LoadingOverlay message="Creating your challenge…" />
{/if}

<style>
	main {
		max-width: 44rem;
		margin: 0 auto;
		padding: 3rem 1.5rem;
	}

	h1 {
		margin-bottom: 0.75rem;
	}

	.subtitle {
		color: var(--text-dim);
		margin: 0 0 1.5rem;
		max-width: 34rem;
	}

	.prefill-hint {
		color: var(--text-dim);
		font-size: 0.85rem;
		margin: 0 0 0.75rem;
	}

	.prefill-hint strong {
		color: var(--warning);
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

	.mode-card.prefilled {
		border-color: var(--accent);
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
