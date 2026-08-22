<script lang="ts">
	import '@fontsource/titillium-web/400.css';
	import '@fontsource/titillium-web/600.css';
	import '@fontsource/titillium-web/700.css';
	import '@fontsource/titillium-web/900.css';
	import '$lib/styles/flags.css';
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import brandIcon from '$lib/assets/brand-icon.svg';
	import { resolve } from '$app/paths';
	import { beforeNavigate, goto, invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { matchHistoryState } from '$lib/state/matchHistoryState.svelte';
	import { matchState } from '$lib/state/matchState.svelte';
	import { authState } from '$lib/state/authState.svelte';
	import ToastStack from '$lib/components/ToastStack.svelte';
	import LeaveMatchConfirm from '$lib/components/LeaveMatchConfirm.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	$effect(() => {
		authState.setFromLayout(data);
	});

	// A mini-season "in progress" is locked in but not yet finished — the
	// draft screen before lock-in stays freely leavable, matching Mode 1/2's
	// existing no-friction design.
	let pendingLeaveUrl = $state<string | null>(null);

	beforeNavigate((navigation) => {
		if (!matchState.lockedIn || matchState.seasonComplete) return;
		if (!navigation.to?.url) return;
		navigation.cancel();
		pendingLeaveUrl = navigation.to.url.href;
	});

	function confirmLeave() {
		if (!pendingLeaveUrl) return;
		const url = pendingLeaveUrl;
		pendingLeaveUrl = null;
		// The destination came from beforeNavigate's own event, not a static
		// route literal — resolve() can't type an arbitrary runtime URL.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(url);
	}

	function cancelLeave() {
		pendingLeaveUrl = null;
	}

	onMount(() => {
		if (!data.supabase) return;
		const {
			data: { subscription }
		} = data.supabase.auth.onAuthStateChange((_event, newSession) => {
			if (newSession?.expires_at !== data.session?.expires_at) {
				invalidate('supabase:auth');
			}
		});
		return () => subscription.unsubscribe();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="top-stripe"></div>

<header class="topbar speed-stripes">
	<div class="topbar-inner">
		<a class="brand" href={resolve('/')}>
			<img class="brand-icon" src={brandIcon} alt="" />
			7CHAMP
		</a>
		<div class="header-right">
			<span class="seasons-stat"
				><span class="dot"></span>Seasons: <strong>{matchHistoryState.entries.length}</strong></span
			>
			<nav>
				<a href={resolve('/rivals')}>Rivals</a>
				<a href={resolve('/album')}>Album</a>
				<a href={resolve('/history')}>History</a>
			</nav>
			{#if authState.isLoggedIn}
				<div class="account-group">
					<a class="account-control" href={resolve('/profile')}>
						{authState.user?.user_metadata?.full_name ?? authState.user?.email ?? 'Profile'}
					</a>
					<button class="account-control" onclick={() => authState.signOut()}>Sign out</button>
				</div>
			{:else}
				<a class="account-control" href={resolve('/login')}>Sign in</a>
			{/if}
		</div>
	</div>
</header>

{@render children()}

<ToastStack />

{#if pendingLeaveUrl}
	<LeaveMatchConfirm onConfirm={confirmLeave} onCancel={cancelLeave} />
{/if}

<style>
	.top-stripe {
		height: 6px;
		background-image: repeating-linear-gradient(to right, var(--accent) 0 16px, #f2f2f5 16px 32px);
	}

	.topbar {
		border-bottom: 1px solid var(--border);
		/* background-color (not the `background` shorthand) so it doesn't reset
		   the background-image the global .speed-stripes class sets on this element. */
		background-color: var(--bg-elevated);
	}

	.topbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		max-width: 60rem;
		margin: 0 auto;
		padding: 0.9rem 1.75rem;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-weight: 900;
		font-size: 1.3rem;
		color: var(--text);
		text-decoration: none;
		letter-spacing: 0.03em;
	}

	.brand-icon {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 0.4rem;
	}

	.brand:hover {
		color: var(--accent);
	}

	.header-right {
		display: flex;
		align-items: center;
		gap: 1.5rem;
	}

	.seasons-stat {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.85rem;
		color: var(--text-dim);
	}

	.seasons-stat strong {
		color: var(--text);
	}

	.dot {
		width: 0.4rem;
		height: 0.4rem;
		border-radius: 50%;
		background: var(--accent);
	}

	nav {
		display: flex;
		gap: 1rem;
	}

	nav a {
		color: var(--text-dim);
		text-decoration: none;
		font-weight: 600;
	}

	nav a:hover {
		color: var(--warning);
	}

	.account-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.account-control {
		font: inherit;
		font-weight: 600;
		font-size: 0.85rem;
		color: var(--text-dim);
		background: none;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.35rem 0.75rem;
		text-decoration: none;
		cursor: pointer;
		transition:
			color 0.15s ease,
			border-color 0.15s ease;
	}

	.account-control:hover {
		color: var(--text);
		border-color: var(--text-dim);
	}
</style>
