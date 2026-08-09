<script lang="ts">
	import PixelArt from './PixelArt.svelte';
	import { CAR_PALETTE, CAR_ROWS } from '$lib/pixelArt';
</script>

<div class="race-loader" role="status" aria-label="Race in progress">
	<div class="road"></div>
	<div class="car">
		<PixelArt rows={CAR_ROWS} palette={CAR_PALETTE} cell={2.5} label="" />
	</div>
</div>

<style>
	.race-loader {
		position: relative;
		height: 3.5rem;
		overflow: hidden;
		border-radius: var(--radius);
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		margin-bottom: 1rem;
	}

	.road {
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		height: 3px;
		background-image: repeating-linear-gradient(
			to right,
			var(--text-dim) 0,
			var(--text-dim) 16px,
			transparent 16px,
			transparent 32px
		);
		animation: road-scroll 0.6s linear infinite;
	}

	.car {
		position: absolute;
		top: 50%;
		transform: translateY(-70%);
		animation: drive-by 3.2s linear infinite;
	}

	@keyframes road-scroll {
		from {
			background-position-x: 0;
		}
		to {
			background-position-x: -32px;
		}
	}

	@keyframes drive-by {
		from {
			left: -6rem;
		}
		to {
			left: 100%;
		}
	}
</style>
