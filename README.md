# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@0.16.6 create --template minimal --types ts --add prettier eslint vitest="usages:unit" sveltekit-adapter="adapter:cloudflare+cfTarget:pages" --install npm .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## Deploying

Push to `development` or `main` — `.github/workflows/deploy.yml` runs
`lint`/`check`/`test`, pushes pending Supabase migrations, then deploys the
Worker (dev for `development`, prod for `main` via `--env production`).
Pull requests into `development` run the same lint/check/test gate without
deploying anything.
Cloudflare Workers Builds' own git-integrated auto-deploy is switched off
for both projects — this pipeline is the only deployer.

No config value is committed anywhere (`wrangler.jsonc` has no `vars`
block). Required GitHub secrets:

- Per **Environment** (Settings → Environments → `development` /
  `production`, each with its own values): `DB_URL` (Supabase direct
  connection string, port 5432), `SUPABASE_URL`, `SUPABASE_ANON_KEY`.
  `production` should have a required-reviewer protection rule.
- Repo-level (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN`
  ("Edit Cloudflare Workers" template), `CLOUDFLARE_ACCOUNT_ID`.

`SUPABASE_SERVICE_ROLE_KEY` is never in this pipeline or in git — set it
only via Cloudflare dashboard → project → Settings → "Variables and
Secrets" (the top section, "used at runtime" — a same-named section under
"Build" further down looks identical but doesn't affect the deployed
Worker).

For local `npm run dev`, copy `.dev.vars.example` to `.dev.vars` and fill
in your dev project's values — `.dev.vars` is gitignored and is how
Wrangler populates `platform.env` locally without anything committed.
