<script lang="ts">
	import { page } from '$app/state';

	// Centralizes per-page <title>/meta so every route gets a real title,
	// description, canonical, and OG/Twitter preview instead of the blank
	// tab title + link-preview the app shipped with. `noindex` covers pages
	// that are personal/ephemeral state (own match history, live game,
	// per-challenge lobby) rather than content worth ranking.
	let {
		title,
		description,
		noindex = false,
		image = '/og-image.png',
		structuredData
	}: {
		title: string;
		description: string;
		noindex?: boolean;
		image?: string;
		/** Rendered as a JSON-LD script element when provided (schema.org structured data). */
		structuredData?: Record<string, unknown>;
	} = $props();

	const siteUrl = 'https://7champ.com';
	const fullTitle = $derived(title === '7Champ' ? title : `${title} · 7Champ`);
	const canonical = $derived(siteUrl + page.url.pathname);
	const imageUrl = $derived(image.startsWith('http') ? image : siteUrl + image);

	// Escapes "<" in the JSON so a closing-script-tag-like sequence inside
	// any structuredData value can't terminate the tag below early.
	const jsonLd = $derived(
		structuredData ? JSON.stringify(structuredData).replaceAll('<', '\\u003c') : null
	);
	const jsonLdHtml = $derived(
		jsonLd ? `<script type="application/ld+json">${jsonLd}<${''}/script>` : null
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />
	{#if noindex}
		<meta name="robots" content="noindex, nofollow" />
	{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="7Champ" />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={imageUrl} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={fullTitle} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	{#if jsonLdHtml}
		<!-- Content is always our own structuredData prop (never user input), and "<" is
		     escaped above — no XSS surface despite the raw @html. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html jsonLdHtml}
	{/if}
</svelte:head>
