<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authState } from '$lib/state/authState.svelte';
	import { toastState } from '$lib/state/toastState.svelte';
	import Seo from '$lib/components/Seo.svelte';

	let password = $state('');
	let loading = $state(false);
	let done = $state(false);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!authState.supabase) return;
		loading = true;
		const { error } = await authState.supabase.auth.updateUser({ password });
		loading = false;
		if (error) {
			toastState.error(error.message);
			return;
		}
		done = true;
		toastState.success('Password updated.');
	}
</script>

<Seo title="Reset Password" description="Set a new password for your 7Champ account." noindex />

<main>
	<h1>Set a new password</h1>

	{#if done}
		<button type="button" class="btn" onclick={() => goto(resolve('/'))}>Continue</button>
	{:else if !authState.isLoggedIn}
		<p class="error">
			This reset link is invalid or has expired — request a new one from the <a
				href={resolve('/login')}>sign-in page</a
			>.
		</p>
	{:else}
		<form onsubmit={handleSubmit}>
			<label>
				New password
				<input
					type="password"
					bind:value={password}
					required
					minlength="6"
					autocomplete="new-password"
				/>
			</label>
			<button type="submit" class="btn" disabled={loading}>Update password</button>
		</form>
	{/if}
</main>

<style>
	main {
		max-width: 24rem;
		margin: 0 auto;
		padding: 3rem 1.5rem;
	}

	h1 {
		margin-bottom: 1.25rem;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
		color: var(--text-dim);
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

	.error {
		color: var(--accent);
	}
</style>
