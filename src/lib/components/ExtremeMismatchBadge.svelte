<div class="extreme-mismatch">Extreme Mismatch</div>

<style>
	.extreme-mismatch {
		margin-top: 0.35rem;
		padding: 0.2rem 0.5rem;
		border-radius: 999px;
		border: 2px solid #f5c518;
		color: #f5c518;
		font-size: 0.65rem;
		font-weight: 900;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		text-align: center;
		box-shadow: 0 0 16px color-mix(in srgb, #f5c518 60%, transparent);
		animation: extreme-mismatch-pulse 1.6s ease-in-out infinite;
	}

	@keyframes extreme-mismatch-pulse {
		0%,
		100% {
			box-shadow: 0 0 10px color-mix(in srgb, #f5c518 45%, transparent);
		}
		50% {
			box-shadow: 0 0 22px color-mix(in srgb, #f5c518 75%, transparent);
		}
	}
</style>
