<script lang="ts">
	import '@fontsource/titillium-web/400.css';
	import '@fontsource/titillium-web/600.css';
	import '@fontsource/titillium-web/700.css';
	import '@fontsource/titillium-web/900.css';
	import 'flag-icons/css/flag-icons.min.css';
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import brandIcon from '$lib/assets/brand-icon.svg';
	import { resolve } from '$app/paths';
	import { matchHistoryState } from '$lib/state/matchHistoryState.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="top-stripe"></div>

<header class="topbar speed-stripes">
	<div class="topbar-inner">
		<a class="brand" href={resolve('/')}>
			<img class="brand-icon" src={brandIcon} alt="" />
			7CHAMP
		</a>
		<div class="header-right">
			<span class="seasons-stat"
				><span class="dot"></span>Seasons: <strong>{matchHistoryState.entries.length}</strong></span
			>
			<nav>
				<a href={resolve('/rivals')}>Rivals</a>
				<a href={resolve('/album')}>Album</a>
				<a href={resolve('/history')}>History</a>
			</nav>
		</div>
	</div>
</header>

{@render children()}

<style>
	.top-stripe {
		height: 6px;
		background-image: repeating-linear-gradient(to right, var(--accent) 0 16px, #f2f2f5 16px 32px);
	}

	.topbar {
		border-bottom: 1px solid var(--border);
		/* background-color (not the `background` shorthand) so it doesn't reset
		   the background-image the global .speed-stripes class sets on this element. */
		background-color: var(--bg-elevated);
	}

	.topbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		max-width: 60rem;
		margin: 0 auto;
		padding: 0.9rem 1.75rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-weight: 900;
		font-size: 1.3rem;
		color: var(--text);
		text-decoration: none;
		letter-spacing: 0.03em;
	}

	.brand-icon {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 0.4rem;
	}

	.brand:hover {
		color: var(--accent);
	}

	.header-right {
		display: flex;
		align-items: center;
		gap: 1.5rem;
	}

	.seasons-stat {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.85rem;
		color: var(--text-dim);
	}

	.seasons-stat strong {
		color: var(--text);
	}

	.dot {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 50%;
		background: var(--accent);
	}

	nav {
		display: flex;
		gap: 1rem;
	}

	nav a {
		color: var(--text-dim);
		text-decoration: none;
		font-weight: 600;
	}

	nav a:hover {
		color: var(--warning);
	}
</style>
