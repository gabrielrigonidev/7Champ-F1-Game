import { MODE_NAMES } from '$lib/format';
import { resultMedal } from '$lib/sim/scoreboard';
import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';

/**
 * A lighter-weight share format than the live match's buildShareGrid — a
 * History entry only stores final standings and picks, not a per-race
 * classification, so there's no race-by-race emoji strip to build here.
 */
export function buildHistoryShareText(entry: AlbumEntry): string {
	const medal = entry.bestDriverPosition !== null ? resultMedal(entry.bestDriverPosition) : null;
	const header = medal ? `7Champ ${medal}` : '7Champ';
	const resultLine = `Drivers P${entry.bestDriverPosition ?? '—'} · Constructors P${entry.bestConstructorPosition ?? '—'}`;
	const pickLines = entry.picks.map((p) => `${p.driverLabel} — ${p.carName}`);
	const lines = [header, MODE_NAMES[entry.mode], resultLine, ...pickLines];
	if (entry.rare) lines.push('⭐ Rare combo');
	return lines.join('\n');
}
