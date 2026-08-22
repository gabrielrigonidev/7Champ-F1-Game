import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envFile = path.join(repoRoot, '.env.migrate');

// Hand-rolled instead of pulling in `dotenv` — this only ever needs to read
// one KEY=value line, not worth a dependency for.
function loadEnvFile(filePath) {
	if (!existsSync(filePath)) {
		console.error(
			`Missing ${filePath} — create it with TEST_DB_URL (direct connection string, port 5432).`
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

// Production migrations run in CI (.github/workflows/deploy.yml), not from
// here — no reason for a prod DB password to sit in a local plaintext file.
// This is just a local/manual helper for iterating against the test DB
// before pushing.
const url = process.env.TEST_DB_URL;
if (!url) {
	console.error('TEST_DB_URL is not set in .env.migrate.');
	process.exit(1);
}

console.log('\n=== Pushing migrations to test (TEST_DB_URL) ===');
try {
	execFileSync('npx', ['supabase', 'db', 'push', '--db-url', url], {
		cwd: repoRoot,
		stdio: 'inherit',
		shell: true
	});
} catch {
	console.error('\nMigration push to test failed.');
	process.exit(1);
}

console.log('\nMigrated successfully.');
