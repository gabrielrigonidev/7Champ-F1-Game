# 7Champ

![SvelteKit](https://img.shields.io/badge/SvelteKit-Svelte_5-FF3E00?logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers_%2B_KV-F38020?logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3FCF8E?logo=supabase&logoColor=white)
![Vitest](https://img.shields.io/badge/tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)

**Play it at [7champ.com](https://7champ.com)**: free, in the browser, no account needed.

<p align="center">
  <img src="static/og-image.png" alt="7Champ" width="600">
</p>

A Formula 1 fantasy-draft game across every era since 1950. You draft drivers and cars blind, from any season, then watch them race a five-race mini-season in an event-driven simulation and try to win the Drivers' or Constructors' championship. The name comes from the record of seven world titles.

## How it plays

- **Two modes.** *Skill Duel*: two drivers share one car, a pure skill comparison ("Senna vs Prost in the same McLaren"). *Garage Build*: one driver plus a speculative car built from the engine of one season and the chassis of another.
- **Blind draft with a budget.** Picks are revealed one card at a time. Rerolling costs part of a budget at an increasing price (15 / 30 / 60), so every reroll is a gamble. An optional **Budget Cap** mode prices every driver and car in millions on a non-linear curve, under a $140M cap.
- **Ratings from real history.** Driver and car ratings (0 to 99) come from real season results (points, finishing position, gap to the teammate, wins), fetched from the [Jolpica-F1](https://github.com/jolpica/jolpica-f1) API.
- **Event-driven race simulation.** Start incidents, safety cars, red flags, surprise rain, DNFs with grid penalties, tire degradation, overtaking windows and photo finishes, weighted by each of the 20 real circuits' characteristics. Real F1 points (25-18-15...) on a grid of 20.
- **Grid Rivals.** Challenge up to two friends with a link: each drafts blind, and all picks race in **the same** shared mini-season. Empty seats are filled with real historical pairings.
- **Sticker album, achievements and match history**, kept in the browser and synced to an account when the player signs in.
- **Wordle-style share grid** of the season in emojis.

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>SvelteKit app (Svelte 5)<br/>race simulation runs here"]
    W["Cloudflare Worker<br/>SvelteKit server routes (/api/*)"]
    KV[("Cloudflare KV<br/>season data cache")]
    J["Jolpica-F1 API<br/>historical results"]
    S[("Supabase<br/>Postgres + Auth")]

    B -- "draft, reroll, Grid Rivals" --> W
    W -- "read-through cache,<br/>stale-while-revalidate" --> KV
    KV -. miss / stale .-> J
    W -- "service key (server only)<br/>Grid Rivals tables" --> S
    B -- "anon key + Row Level Security<br/>own history, stickers, achievements" --> S
```

- **Edge-hosted full stack.** SvelteKit on Cloudflare Workers: pages and API routes in one codebase, served at the edge.
- **Deterministic, seedable simulation.** `simulateRace` is a pure function: the same grid, track and seed always produce the same race (a `mulberry32` PRNG). That is what makes Grid Rivals a single shared race: every player's browser runs the same simulation from the challenge's seed and the same locked grid.
- **Server-side draft for multiplayer.** In Grid Rivals every pick is drawn on the server and stored against the player; the submit endpoint never accepts picks from the request, so picks cannot be forged.
- **Race-free challenge locking.** The grid is locked with a conditional update (`locked_at IS NULL`), so two players finishing at the same moment cannot lock two different grids.
- **Resilient data source.** Jolpica is a shared free tier that rate-limits bursts: requests retry with exponential backoff on `429`, and season data is cached in KV with stale-while-revalidate, so no player waits on the upstream API.
- **Two data-access patterns on purpose.** Shared multiplayer data goes through server routes with the service key; per-user data (history, stickers, achievements, profile) is read straight from the browser with the public anon key and protected by Row Level Security (`auth.uid() = user_id`).
- **Guest first.** Everything works without an account (local storage). On sign-in, local and remote data are merged (for example, a sticker collected on two devices keeps the earliest date).
- **Separate environments.** Development and production run as separate Workers, each with its own Supabase project, so development never touches real players' data.

## Tech stack

| Area | Technologies |
| --- | --- |
| App | SvelteKit 2, Svelte 5 (runes), TypeScript, Vite |
| Hosting | Cloudflare Workers (`@sveltejs/adapter-cloudflare`), Cloudflare KV |
| Data | Supabase (Postgres, Auth with Google and email, Row Level Security), Jolpica-F1 API |
| Database migrations | Supabase CLI, versioned SQL in `supabase/migrations/` |
| Quality | Vitest (25 test files: rating engine, simulation, RNG, merges, cache), ESLint, Prettier, `svelte-check` |
| CI/CD | GitHub Actions: lint, type check and tests, then migrations and deploy |

## Project structure

```
src/
├── lib/
│   ├── ratingEngine/   driver, car, adaptation and final ratings; cost and reroll curves
│   ├── sim/            seedable RNG, race simulation, race events, mini-season, standings
│   ├── album/          stickers, rarity, achievements, local/remote merges, share text
│   ├── data/           the 20 circuits and their characteristics
│   ├── state/          app state with Svelte 5 runes (match, history, album, auth)
│   ├── server/
│   │   ├── jolpica/    API client (retry with backoff) and mappers
│   │   ├── cache/      KV read-through cache with stale-while-revalidate
│   │   ├── pool/       draft pool, rerolls, real historical pairings
│   │   └── supabase/   Grid Rivals persistence and account deletion
│   └── components/     cards, rating badges, track and pixel-art car diagrams
├── routes/
│   ├── play/ rivals/ album/ history/ profile/ login/   pages
│   └── api/            draft/pool, draft/reroll, rivals (create, join, submit), account/delete, health
└── hooks.server.ts     Supabase session from cookies, verified with getUser()
supabase/migrations/    versioned schema and RLS policies
```

## Running locally

Requirements: Node.js 22 (the version CI uses) and npm.

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in your dev Supabase project's values
npm run dev
```

Single-player modes work without Supabase configured: the app falls back to signed-out mode. Grid Rivals and accounts need a Supabase project.

```bash
npm run test        # unit tests (Vitest)
npm run check       # type check
npm run lint        # Prettier + ESLint
npm run db:migrate  # apply supabase/migrations to the dev database (TEST_DB_URL in .env.migrate)
```

## Deployment

Pushing to `development` or `main` runs `.github/workflows/deploy.yml`: lint, type check and tests, then pending Supabase migrations are pushed and the Worker is deployed (development for `development`, production for `main` with `--env production`). Pull requests into `development` run the same checks without deploying. Cloudflare's own git-integrated auto-deploy is off, so this pipeline is the only deployer.

No configuration value is committed (`wrangler.jsonc` has no `vars` block). Required GitHub secrets:

- Per **environment** (`development` and `production`, each with its own values): `DB_URL` (Supabase direct connection string, port 5432), `SUPABASE_URL`, `SUPABASE_ANON_KEY`. `production` should have a required-reviewer protection rule.
- Repository level: `CLOUDFLARE_API_TOKEN` ("Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`.

`SUPABASE_SERVICE_ROLE_KEY` is never in the pipeline or in git: set it only in the Cloudflare dashboard (project → Settings → Variables and Secrets, the runtime section, not the one under "Build").

For local development, `.dev.vars` (git-ignored) is how Wrangler fills `platform.env`.

## Data and credits

Historical results come from the [Jolpica-F1 API](https://github.com/jolpica/jolpica-f1). Circuit layouts are traced from Wikimedia Commons maps. 7Champ is an unofficial fan project, not affiliated with Formula 1 or any team.
