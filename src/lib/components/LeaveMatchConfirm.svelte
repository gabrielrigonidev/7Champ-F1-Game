<script lang="ts">
	import { fade } from 'svelte/transition';

	interface Props {
		onConfirm: () => void;
		onCancel: () => void;
	}
	let { onConfirm, onCancel }: Props = $props();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onCancel();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Click-outside cancels (same as staying); keyboard users get Escape via
     the window listener above, and both buttons are independently focusable. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- eslint-disable-next-line svelte/a11y_click_events_have_key_events -->
<div class="backdrop" role="presentation" onclick={onCancel} transition:fade={{ duration: 180 }}>
	<div
		class="modal"
		role="alertdialog"
		aria-modal="true"
		aria-label="Leave mini-season?"
		tabindex="-1"
		onclick={(event) => event.stopPropagation()}
	>
		<h2>Race in progress</h2>
		<p>You'll lose this mini-season's progress if you leave now.</p>
		<div class="modal-footer">
			<button type="button" class="btn" onclick={onCancel}>Stay and race</button>
			<button type="button" class="btn btn-secondary" onclick={onConfirm}>Leave anyway</button>
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 95;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1.5rem;
		background: color-mix(in srgb, var(--bg) 82%, transparent);
		backdrop-filter: blur(3px);
	}

	.modal {
		width: min(24rem, 100%);
		text-align: center;
		background: var(--bg-elevated);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 1.75rem 1.5rem;
		box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
	}

	.modal h2 {
		margin: 0 0 0.5rem;
		font-size: 1.15rem;
	}

	.modal p {
		margin: 0 0 1.5rem;
		color: var(--text-dim);
		font-size: 0.9rem;
		line-height: 1.5;
	}

	.modal-footer {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
</style>
