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
	import { afterNavigate, beforeNavigate, goto, invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { authState } from '$lib/state/authState.svelte';
	import ToastStack from '$lib/components/ToastStack.svelte';
	import LeaveMatchConfirm from '$lib/components/LeaveMatchConfirm.svelte';
	import type { LayoutProps } from './$types';

	type MatchState = typeof import('$lib/state/matchState.svelte').matchState;
	type MatchHistoryState = typeof import('$lib/state/matchHistoryState.svelte').matchHistoryState;

	let { children, data }: LayoutProps = $props();

	// Lazy-loaded rather than statically imported: these pull in the full
	// game-simulation engine (draft pool, mini-season sim, reroll cost curve)
	// and the album/achievements merge logic just for this header badge and
	// the leave-guard below — every route, including /login and /privacy,
	// was paying to parse that whole engine as part of the shared layout
	// chunk. Any route that actually plays the game (/play) already imports
	// matchState itself, so this resolves from the same cached module.
	let matchState = $state<MatchState | null>(null);
	let matchHistoryState = $state<MatchHistoryState | null>(null);

	onMount(async () => {
		const [{ matchState: ms }, { matchHistoryState: mhs }] = await Promise.all([
			import('$lib/state/matchState.svelte'),
			import('$lib/state/matchHistoryState.svelte')
		]);
		matchState = ms;
		matchHistoryState = mhs;
	});

	$effect(() => {
		authState.setFromLayout(data);
	});

	// A mini-season "in progress" is locked in but not yet finished — the
	// draft screen before lock-in stays freely leavable, matching Mode 1/2's
	// existing no-friction design.
	let pendingLeaveUrl = $state<string | null>(null);

	// Narrow-viewport header: nav/account controls collapse behind this
	// toggle below ~700px (see .menu-toggle's media query) — closed on every
	// navigation so it never stays stuck open after tapping a link.
	let mobileMenuOpen = $state(false);
	afterNavigate(() => {
		mobileMenuOpen = false;
	});

	beforeNavigate((navigation) => {
		if (!matchState || !matchState.lockedIn || matchState.seasonComplete) return;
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

<div class="app-shell">
	<div class="top-stripe"></div>

	<header class="topbar speed-stripes">
		<div class="topbar-inner">
			<a class="brand" href={resolve('/')}>
				<img class="brand-icon" src={brandIcon} alt="" />
				7CHAMP
			</a>
			<div class="header-right">
				<span class="seasons-stat"
					><span class="dot"></span>Seasons:
					<strong>{matchHistoryState?.entries.length ?? 0}</strong></span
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

			<button
				class="menu-toggle"
				class:open={mobileMenuOpen}
				aria-label="Menu"
				aria-expanded={mobileMenuOpen}
				onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
			>
				<span></span>
				<span></span>
				<span></span>
			</button>
		</div>

		{#if mobileMenuOpen}
			<div class="mobile-menu">
				<span class="seasons-stat"
					><span class="dot"></span>Seasons:
					<strong>{matchHistoryState?.entries.length ?? 0}</strong></span
				>
				<nav>
					<a href={resolve('/rivals')}>Rivals</a>
					<a href={resolve('/album')}>Album</a>
					<a href={resolve('/history')}>History</a>
				</nav>
				{#if authState.isLoggedIn}
					<a href={resolve('/profile')}>
						{authState.user?.user_metadata?.full_name ?? authState.user?.email ?? 'Profile'}
					</a>
					<button
						class="account-control"
						onclick={() => {
							authState.signOut();
							mobileMenuOpen = false;
						}}
					>
						Sign out
					</button>
				{:else}
					<a href={resolve('/login')}>Sign in</a>
				{/if}
			</div>
		{/if}
	</header>

	<div class="page-content">
		{@render children()}
	</div>

	<footer class="site-footer">
		<a href={resolve('/privacy')}>Privacy Policy</a>
	</footer>
</div>

<ToastStack />

{#if pendingLeaveUrl}
	<LeaveMatchConfirm onConfirm={confirmLeave} onCancel={cancelLeave} />
{/if}

<style>
	/* Pins the footer to the bottom of the viewport on short pages (a draft
	   screen, a single race card) instead of it trailing right after the
	   content and floating alone in whatever empty space is left above the
	   real bottom edge — on tall pages this has no effect, footer just
	   follows the content as normal. */
	.app-shell {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	.page-content {
		flex: 1;
	}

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

	.menu-toggle {
		display: none;
		flex-direction: column;
		justify-content: center;
		gap: 0.3rem;
		width: 2.25rem;
		height: 2.25rem;
		padding: 0;
		background: none;
		border: none;
		cursor: pointer;
	}

	.menu-toggle span {
		display: block;
		height: 2px;
		background: var(--text);
		border-radius: 1px;
		transition:
			transform 0.15s ease,
			opacity 0.15s ease;
	}

	.menu-toggle.open span:nth-child(1) {
		transform: translateY(0.4rem) rotate(45deg);
	}

	.menu-toggle.open span:nth-child(2) {
		opacity: 0;
	}

	.menu-toggle.open span:nth-child(3) {
		transform: translateY(-0.4rem) rotate(-45deg);
	}

	.mobile-menu {
		display: none;
	}

	/* Below this width the header-right row (seasons stat + nav + account
	   controls) no longer fits without overflowing the viewport — collapse
	   it behind the hamburger toggle instead. */
	@media (max-width: 700px) {
		.header-right {
			display: none;
		}

		.menu-toggle {
			display: flex;
		}

		.mobile-menu {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			gap: 1rem;
			padding: 1rem 1.75rem 1.5rem;
			border-top: 1px solid var(--border);
			background-color: var(--bg-elevated);
		}

		.mobile-menu nav {
			flex-direction: column;
			gap: 0.75rem;
		}

		.mobile-menu nav a,
		.mobile-menu > a {
			font-size: 1rem;
			padding: 0.25rem 0;
		}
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

	.site-footer {
		max-width: 60rem;
		margin: 0 auto;
		padding: 2rem 1.75rem;
		text-align: center;
	}

	.site-footer a {
		color: var(--text-dim);
		font-size: 0.85rem;
		text-decoration: none;
	}

	.site-footer a:hover {
		color: var(--text);
	}
</style>
