<script lang="ts">
	import { fade } from 'svelte/transition';

	interface Props {
		onConfirm: () => void;
		onCancel: () => void;
		deleting: boolean;
	}
	let { onConfirm, onCancel, deleting }: Props = $props();

	const CONFIRM_WORD = 'DELETE';
	let typed = $state('');
	const canConfirm = $derived(typed.trim() === CONFIRM_WORD && !deleting);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onCancel();
	}

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (canConfirm) onConfirm();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- Click-outside cancels (same as Cancel); keyboard users get Escape via
     the window listener above, and both buttons are independently focusable. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- eslint-disable-next-line svelte/a11y_click_events_have_key_events -->
<div class="backdrop" role="presentation" onclick={onCancel} transition:fade={{ duration: 180 }}>
	<div
		class="modal"
		role="alertdialog"
		aria-modal="true"
		aria-label="Delete your account?"
		tabindex="-1"
		onclick={(event) => event.stopPropagation()}
	>
		<h2>Delete your account</h2>
		<p>
			This permanently erases your profile, Match History, Sticker Album, and achievements. There is
			no undo.
		</p>
		<form onsubmit={handleSubmit}>
			<label>
				Type {CONFIRM_WORD} to confirm
				<input
					type="text"
					bind:value={typed}
					autocomplete="off"
					spellcheck="false"
					disabled={deleting}
				/>
			</label>
			<div class="modal-footer">
				<button type="button" class="btn" onclick={onCancel} disabled={deleting}
					>Keep my account</button
				>
				<button type="submit" class="btn btn-secondary" disabled={!canConfirm}>
					{deleting ? 'Deleting…' : 'Delete my account'}
				</button>
			</div>
		</form>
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
		width: min(26rem, 100%);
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
		margin: 0 0 1.25rem;
		color: var(--text-dim);
		font-size: 0.9rem;
		line-height: 1.5;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
		color: var(--text-dim);
		text-align: left;
		margin-bottom: 1.25rem;
	}

	input {
		font: inherit;
		color: var(--text);
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.55rem 0.75rem;
	}

	input:focus {
		outline: none;
		border-color: var(--accent);
	}

	.modal-footer {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
</style>
