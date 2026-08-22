<script lang="ts">
	import { fly } from 'svelte/transition';
	import { toastState } from '$lib/state/toastState.svelte';
</script>

<div class="toast-stack">
	{#each toastState.toasts as toast (toast.id)}
		<div
			class="toast toast-{toast.kind}"
			role="status"
			in:fly={{ x: 24, duration: 200 }}
			out:fly={{ x: 24, duration: 150 }}
		>
			<span class="toast-message">{toast.message}</span>
			<button
				class="dismiss"
				onclick={() => toastState.dismiss(toast.id)}
				aria-label="Dismiss notification"
			>
				×
			</button>
		</div>
	{/each}
</div>

<style>
	.toast-stack {
		position: fixed;
		top: 1.25rem;
		right: 1.25rem;
		z-index: 100;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		width: min(22rem, calc(100vw - 2.5rem));
	}

	.toast {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-left: 3px solid var(--border);
		border-radius: var(--radius);
		padding: 0.75rem 0.85rem;
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
	}

	.toast-success {
		border-left-color: var(--success);
	}

	.toast-error {
		border-left-color: var(--accent);
	}

	.toast-message {
		flex: 1;
		font-size: 0.85rem;
		line-height: 1.4;
		color: var(--text);
	}

	.dismiss {
		flex-shrink: 0;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.1rem;
	}

	.dismiss:hover {
		color: var(--text);
	}
</style>
