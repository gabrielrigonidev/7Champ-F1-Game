<script lang="ts">
	import { fade } from 'svelte/transition';
	import brandIcon from '$lib/assets/brand-icon.svg';

	interface Props {
		message?: string;
	}
	let { message = 'Loading…' }: Props = $props();
</script>

<!-- Full-screen loading state for network-bound flows (draft pool, reroll,
     lock-in, Grid Rivals create/join) — the deployed Worker's KV+Jolpica
     round trips are visibly slower than local dev, so these need to read as
     "working", not "frozen". -->
<div class="loading-overlay" role="status" aria-live="polite" transition:fade={{ duration: 150 }}>
	<div class="mark">
		<img class="logo" src={brandIcon} alt="" />
		<span class="ring"></span>
	</div>
	<p>{message}</p>
</div>

<style>
	.loading-overlay {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.25rem;
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		backdrop-filter: blur(2px);
	}

	.mark {
		position: relative;
		width: 5rem;
		height: 5rem;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.logo {
		width: 3rem;
		height: 3rem;
		border-radius: 0.6rem;
		z-index: 1;
	}

	/* Fast conic-gradient trail ring — reads as more "alive" than a plain
	   two-tone spin at this size, without needing a new asset. */
	.ring {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: conic-gradient(from 0deg, transparent 0%, var(--accent) 100%);
		mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px));
		-webkit-mask: radial-gradient(
			farthest-side,
			transparent calc(100% - 4px),
			#000 calc(100% - 4px)
		);
		animation: spin 0.65s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	p {
		margin: 0;
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--text-dim);
	}
</style>
