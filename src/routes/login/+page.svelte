<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { authState } from '$lib/state/authState.svelte';
	import { toastState } from '$lib/state/toastState.svelte';
	import Seo from '$lib/components/Seo.svelte';

	type Mode = 'signin' | 'signup' | 'forgot';

	let mode = $state<Mode>('signin');
	let email = $state('');
	let password = $state('');
	let loading = $state(false);

	// Only a same-origin relative path is accepted — a bare "/" prefix without
	// a second leading slash (which would make the browser treat it as
	// protocol-relative to another host) — otherwise ?redirect= would be an
	// open-redirect vector.
	const redirectTo = $derived.by(() => {
		const raw = page.url.searchParams.get('redirect');
		return raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
	});
	const callbackUrl = $derived(
		`${page.url.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`
	);

	function switchMode(next: Mode) {
		mode = next;
	}

	async function handleSignIn(event: SubmitEvent) {
		event.preventDefault();
		if (!authState.supabase) return;
		loading = true;
		const { error } = await authState.supabase.auth.signInWithPassword({ email, password });
		loading = false;
		if (error) {
			toastState.error(error.message);
			return;
		}
		toastState.success('Signed in successfully.');
		// redirectTo is a runtime string from ?redirect= — it can be any route
		// in the app, so resolve()'s statically-typed route literal can't
		// express it here. Already validated same-origin-relative above.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(redirectTo);
	}

	async function handleSignUp(event: SubmitEvent) {
		event.preventDefault();
		if (!authState.supabase) return;
		loading = true;
		const { data, error } = await authState.supabase.auth.signUp({
			email,
			password,
			options: { emailRedirectTo: callbackUrl }
		});
		loading = false;
		if (error) {
			toastState.error(error.message);
			return;
		}
		if (data.session) {
			toastState.success('Account created — welcome to 7Champ.');
			// redirectTo is a runtime string from ?redirect= — it can be any route
			// in the app, so resolve()'s statically-typed route literal can't
			// express it here. Already validated same-origin-relative above.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(redirectTo);
			return;
		}
		toastState.success('Account created — check your inbox to confirm your email.');
	}

	async function handleForgotPassword(event: SubmitEvent) {
		event.preventDefault();
		if (!authState.supabase) return;
		loading = true;
		const { error } = await authState.supabase.auth.resetPasswordForEmail(email, {
			redirectTo: `${page.url.origin}/auth/callback?next=${encodeURIComponent('/auth/reset-password')}`
		});
		loading = false;
		if (error) {
			toastState.error(error.message);
			return;
		}
		toastState.success('Password reset link sent — check your inbox.');
	}
</script>

<Seo title="Sign In" description="Sign in or create a 7Champ account." noindex />

<main>
	<h1>Sign in</h1>
	<p class="subtitle">
		Save your Match History, Sticker Album, and achievements to your account — and play Grid Rivals
		with friends.
	</p>

	{#if !authState.supabase}
		<p class="error">Sign-in isn't available right now — try again in a moment.</p>
	{:else}
		<p class="google-notice">Sign in with Google — coming in a future update.</p>

		{#if mode === 'forgot'}
			<form onsubmit={handleForgotPassword}>
				<label>
					Email
					<input type="email" bind:value={email} required autocomplete="email" />
				</label>
				<button type="submit" class="btn" disabled={loading}>Send reset link</button>
			</form>
			<p class="switch-link">
				<button type="button" onclick={() => switchMode('signin')}>Back to sign in</button>
			</p>
		{:else}
			<form onsubmit={mode === 'signin' ? handleSignIn : handleSignUp}>
				<label>
					Email
					<input type="email" bind:value={email} required autocomplete="email" />
				</label>
				<label>
					Password
					<input
						type="password"
						bind:value={password}
						required
						minlength="6"
						autocomplete={mode === 'signin' ? 'current-password' : 'new-password'}
					/>
				</label>
				<button type="submit" class="btn" disabled={loading}>
					{mode === 'signin' ? 'Sign in' : 'Sign up'}
				</button>
			</form>
			<p class="switch-link">
				{#if mode === 'signin'}
					<button type="button" onclick={() => switchMode('forgot')}>Forgot password?</button>
					<span class="sep">·</span>
					<button type="button" onclick={() => switchMode('signup')}>Create an account</button>
				{:else}
					<button type="button" onclick={() => switchMode('signin')}>
						Already have an account? Sign in
					</button>
				{/if}
			</p>
		{/if}
	{/if}
</main>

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

	.google-notice {
		margin: 0 0 1.25rem;
		padding: 0.6rem 0.75rem;
		border: 1px dashed var(--border);
		border-radius: var(--radius);
		color: var(--text-dim);
		font-size: 0.82rem;
		text-align: center;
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

	.switch-link {
		margin: 1rem 0 0;
		font-size: 0.85rem;
		text-align: center;
	}

	.switch-link button {
		font: inherit;
		color: var(--warning);
		background: none;
		border: none;
		padding: 0;
		cursor: pointer;
		text-decoration: underline;
	}

	.switch-link button:hover {
		color: var(--accent-hover);
	}

	.sep {
		color: var(--text-dim);
		margin: 0 0.4rem;
	}

	.error {
		margin-top: 1rem;
		color: var(--accent);
	}
</style>
