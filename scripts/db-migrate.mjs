import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envFile = path.join(repoRoot, '.env.migrate');

// Hand-rolled instead of pulling in `dotenv` — this only ever needs to read
// two KEY=value lines, not worth a dependency for.
function loadEnvFile(filePath) {
	if (!existsSync(filePath)) {
		console.error(
			`Missing ${filePath} — create it with PROD_DB_URL and TEST_DB_URL (direct connection strings, port 5432).`
		);
		process.exit(1);
	}
	for (const line of readFileSync(filePath, 'utf8').split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eq = trimmed.indexOf('=');
		if (eq === -1) continue;
		const key = trimmed.slice(0, eq).trim();
		const value = trimmed.slice(eq + 1).trim();
		if (!(key in process.env)) process.env[key] = value;
	}
}

loadEnvFile(envFile);

const targets = [
	{ label: 'production', envVar: 'PROD_DB_URL' },
	{ label: 'test', envVar: 'TEST_DB_URL' }
];

// Fail-fast: if production fails, don't touch test either — better to stop
// and investigate than end up with the two databases out of sync in a new way.
for (const { label, envVar } of targets) {
	const url = process.env[envVar];
	if (!url) {
		console.error(`${envVar} is not set in .env.migrate.`);
		process.exit(1);
	}
	console.log(`\n=== Pushing migrations to ${label} (${envVar}) ===`);
	try {
		execFileSync('npx', ['supabase', 'db', 'push', '--db-url', url], {
			cwd: repoRoot,
			stdio: 'inherit',
			shell: true
		});
	} catch {
		console.error(
			`\nMigration push to ${label} failed — stopped before touching the remaining target(s).`
		);
		process.exit(1);
	}
}

console.log('\nAll targets migrated successfully.');
