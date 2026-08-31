<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authState } from '$lib/state/authState.svelte';
	import { profileState } from '$lib/state/profileState.svelte';
	import { toastState } from '$lib/state/toastState.svelte';
	import { COUNTRIES } from '$lib/countries';
	import Seo from '$lib/components/Seo.svelte';
	import DeleteAccountConfirm from '$lib/components/DeleteAccountConfirm.svelte';

	let username = $state('');
	let country = $state('');
	let initialized = $state(false);

	let showDeleteConfirm = $state(false);
	let deleting = $state(false);

	async function deleteAccount() {
		deleting = true;
		try {
			const res = await fetch('/api/account/delete', { method: 'POST' });
			if (!res.ok) throw new Error(`delete failed: ${res.status}`);
			showDeleteConfirm = false;
			await authState.signOut();
			toastState.success('Your account has been deleted.');
			await goto(resolve('/'));
		} catch {
			toastState.error("Couldn't delete your account — try again in a moment.");
		} finally {
			deleting = false;
		}
	}

	onMount(async () => {
		if (!authState.supabase) return;
		await profileState.load(authState.supabase);
		if (profileState.profile) {
			username = profileState.profile.username;
			country = profileState.profile.country;
		}
		initialized = true;
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!authState.supabase) return;
		const trimmedUsername = username.trim();
		const ok = await profileState.save(authState.supabase, trimmedUsername, country);
		if (ok) {
			toastState.success('Profile saved.');
		} else {
			toastState.error("Couldn't save your profile — try again in a moment.");
		}
	}
</script>

<Seo title="Your Profile" description="Manage your 7Champ display name and country." noindex />

<main>
	<h1>Your profile</h1>
	<p class="subtitle">
		Set a display name and country — used across Match History and Grid Rivals.
	</p>

	{#if !authState.supabase}
		<p class="error">Profile editing isn't available right now — try again in a moment.</p>
	{:else if !initialized || profileState.loading}
		<p class="loading-text">Loading…</p>
	{:else}
		<form onsubmit={handleSubmit}>
			<label>
				Username
				<input
					type="text"
					bind:value={username}
					required
					minlength="3"
					maxlength="24"
					autocomplete="nickname"
				/>
			</label>
			<label>
				Country
				<select bind:value={country} required>
					<option value="" disabled selected={country === ''}>Select a country</option>
					{#each COUNTRIES as c (c.code)}
						<option value={c.code}>{c.name}</option>
					{/each}
				</select>
			</label>
			<button type="submit" class="btn" disabled={profileState.saving}>
				{profileState.saving ? 'Saving…' : 'Save profile'}
			</button>
		</form>

		<section class="danger-zone">
			<h2>Danger zone</h2>
			<p class="subtitle">
				Permanently deletes your profile, Match History, Sticker Album, and achievements. This can't
				be undone.
			</p>
			<button class="btn btn-secondary" onclick={() => (showDeleteConfirm = true)}>
				Delete account
			</button>
		</section>
	{/if}
</main>

{#if showDeleteConfirm}
	<DeleteAccountConfirm
		{deleting}
		onConfirm={deleteAccount}
		onCancel={() => (showDeleteConfirm = false)}
	/>
{/if}

<style>
	main {
		max-width: 24rem;
		margin: 0 auto;
		padding: 3rem 1.5rem;
	}

	h1 {
		margin-bottom: 0.75rem;
	}

	.subtitle {
		color: var(--text-dim);
		margin: 0 0 1.5rem;
	}

	.loading-text {
		color: var(--text-dim);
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

	input,
	select {
		font: inherit;
		color: var(--text);
		background: var(--bg-elevated-2);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.55rem 0.75rem;
	}

	input:focus,
	select:focus {
		outline: none;
		border-color: var(--accent);
	}

	.error {
		color: var(--accent);
	}

	.danger-zone {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border);
	}

	.danger-zone h2 {
		font-size: 1rem;
		margin-bottom: 0.5rem;
	}
</style>
