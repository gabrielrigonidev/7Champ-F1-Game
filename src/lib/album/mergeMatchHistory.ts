import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';

const MAX_HISTORY_ENTRIES = 300;

export interface MatchHistoryMergeResult {
	/** Local-only entries the remote account doesn't have yet — upload these. */
	toInsertRemote: AlbumEntry[];
	/** The reconciled set both sides should end up holding, newest first. */
	merged: AlbumEntry[];
}

/**
 * Reconciles a device's local Match History against an account's remote
 * copy on login. Entries are immutable once recorded (recordMatch() never
 * edits a past entry), so this is a pure union-by-id, not a field-level
 * merge — whichever side already has a given id keeps its copy.
 */
export function mergeMatchHistoryEntries(
	local: AlbumEntry[],
	remote: AlbumEntry[]
): MatchHistoryMergeResult {
	const remoteIds = new Set(remote.map((entry) => entry.id));
	const toInsertRemote = local.filter((entry) => !remoteIds.has(entry.id));

	const localIds = new Set(local.map((entry) => entry.id));
	const remoteOnly = remote.filter((entry) => !localIds.has(entry.id));

	const merged = [...local, ...remoteOnly]
		.sort((a, b) => b.completedAt.localeCompare(a.completedAt))
		.slice(0, MAX_HISTORY_ENTRIES);

	return { toInsertRemote, merged };
}
