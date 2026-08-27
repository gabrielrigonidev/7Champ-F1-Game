import type { RequestHandler } from './$types';

// Only the two pages worth ranking — everything else is personal/ephemeral
// state (own match history, live game, per-challenge lobby) and carries a
// noindex meta tag instead (see $lib/components/Seo.svelte).
const ROUTES = ['/', '/rivals', '/privacy'];

export const GET: RequestHandler = () => {
	const siteUrl = 'https://7champ.com';
	const urls = ROUTES.map((route) => `\t<url><loc>${siteUrl}${route}</loc></url>`).join('\n');
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(body, { headers: { 'Content-Type': 'application/xml' } });
};
