<script lang="ts">
	import { ratingTier } from '$lib/ratingEngine/ratingTier';

	interface Props {
		/** Null only for stickers collected before rating was tracked. */
		value: number | null;
	}
	let { value }: Props = $props();

	const tier = $derived(value === null ? 'low' : ratingTier(value));
</script>

<div class="rating-badge tier-{tier}">
	<span class="rating-value">{value ?? '—'}</span>
	<span class="rating-label">Rating</span>
</div>

<style>
	.rating-badge {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 999px;
		border: 3px solid var(--border);
		background: var(--bg-elevated-2);
		margin: 0.35rem 0;
	}

	.rating-value {
		font-size: 1.6rem;
		font-weight: 900;
		line-height: 1;
	}

	.rating-label {
		font-size: 0.55rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-dim);
	}

	.tier-low {
		border-color: var(--border);
	}
	.tier-low .rating-value {
		color: var(--text-dim);
	}

	.tier-mid {
		border-color: var(--warning);
	}
	.tier-mid .rating-value {
		color: var(--warning);
	}

	.tier-high {
		border-color: var(--accent);
		box-shadow: 0 0 10px color-mix(in srgb, var(--accent) 45%, transparent);
	}
	.tier-high .rating-value {
		color: var(--accent-hover);
	}

	.tier-elite {
		border-color: #f5c518;
		box-shadow: 0 0 16px color-mix(in srgb, #f5c518 60%, transparent);
		animation: elite-pulse 1.6s ease-in-out infinite;
	}
	.tier-elite .rating-value {
		color: #f5c518;
	}

	@keyframes elite-pulse {
		0%,
		100% {
			box-shadow: 0 0 10px color-mix(in srgb, #f5c518 45%, transparent);
		}
		50% {
			box-shadow: 0 0 22px color-mix(in srgb, #f5c518 75%, transparent);
		}
	}
</style>
