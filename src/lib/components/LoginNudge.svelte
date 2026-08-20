<script lang="ts">
	import { fly } from 'svelte/transition';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { loadJSON, saveJSON } from '$lib/persist/localStorage';
	import { authState } from '$lib/state/authState.svelte';

	interface Props {
		/** Dismissal is remembered per distinct nudge placement, not globally —
		 * e.g. dismissing the one on /play shouldn't hide the one on /history. */
		storageKey: string;
		message: string;
		redirectTo: string;
	}
	let { storageKey, message, redirectTo }: Props = $props();

	// storageKey is fixed per call site (a literal at each usage) — only the
	// initial read matters, so untrack it explicitly instead of letting the
	// compiler warn about a reactive value read outside a derived.
	let dismissed = $state(untrack(() => loadJSON(storageKey, false)));

	function dismiss() {
		dismissed = true;
		saveJSON(storageKey, true);
	}
</script>

{#if !authState.isLoggedIn && !dismissed}
	<div class="login-nudge card" in:fly={{ y: 8, duration: 200 }}>
		<button class="dismiss" onclick={dismiss} aria-label="Dismiss">×</button>
		<p>{message}</p>
		<a
			class="btn btn-secondary"
			href="{resolve('/login')}?redirect={encodeURIComponent(redirectTo)}"
		>
			Sign in
		</a>
	</div>
{/if}

<style>
	.login-nudge {
		position: relative;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.9rem;
		margin: 1.25rem 0;
	}

	.login-nudge p {
		flex: 1;
		min-width: 14rem;
		margin: 0;
		padding-right: 1rem;
		color: var(--text-dim);
	}

	.login-nudge .btn {
		flex-shrink: 0;
		font-size: 0.85rem;
		padding: 0.45rem 0.9rem;
	}

	.dismiss {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
		background: none;
		border: none;
		color: var(--text-dim);
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
		padding: 0.2rem;
	}

	.dismiss:hover {
		color: var(--text);
	}
</style>
