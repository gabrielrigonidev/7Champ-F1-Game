<script lang="ts">
	import Seo from '$lib/components/Seo.svelte';
</script>

<Seo title="Privacy Policy" description="How 7Champ collects, uses, and protects your data." />

<main>
	<h1>Privacy Policy</h1>
	<p class="updated">Last updated: 30 August 2026</p>

	<section>
		<h2>What we collect</h2>
		<p>
			If you create an account, we collect your email address and, if you choose to set them, a
			display name and country — used to identify you in Match History and Grid Rivals. Your match
			history, sticker collection, and achievements are stored against your account so they carry
			across devices.
		</p>
		<p>
			If you play without an account, your match history, sticker collection, and achievements are
			stored only in your browser (local storage) and never leave your device.
		</p>
	</section>

	<section>
		<h2>How we use it</h2>
		<p>
			Solely to run the game: authenticating you, saving your progress, and showing your stats back
			to you. We don't sell your data or share it with third parties for marketing.
		</p>
	</section>

	<section>
		<h2>Cookies</h2>
		<p>
			We use a session cookie to keep you signed in. If we enable advertising on this site, our ad
			provider may set its own cookies to serve and measure ads — we'll update this page when that
			happens.
		</p>
	</section>

	<section>
		<h2>Third parties</h2>
		<p>
			Account data and game data are stored with Supabase, our database and authentication provider.
			The site is hosted on Cloudflare. Neither uses your data beyond providing that infrastructure
			to us.
		</p>
	</section>

	<section>
		<h2>Your choices</h2>
		<p>
			You can update your display name and country any time from your profile page. You can also
			permanently delete your account — profile, Match History, Sticker Album, and achievements —
			yourself from your profile page's "Danger zone", or by contacting us at the address below.
		</p>
	</section>

	<section>
		<h2>Contact</h2>
		<p>Questions about this policy: <a href="mailto:hello@7champ.com">hello@7champ.com</a></p>
	</section>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 2rem 1.5rem 4rem;
	}

	h1 {
		margin-bottom: 0.25rem;
	}

	.updated {
		color: var(--text-dim);
		font-size: 0.85rem;
		margin-top: 0;
	}

	section {
		margin-top: 2rem;
	}

	h2 {
		font-size: 1.1rem;
		margin-bottom: 0.5rem;
	}

	p {
		color: var(--text-dim);
		line-height: 1.6;
	}

	a {
		color: var(--accent);
	}
</style>
