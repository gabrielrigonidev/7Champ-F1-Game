import type { AchievementProgress } from '$lib/state/matchHistoryState.svelte';

/**
 * Reconciles a device's local achievement progress against an account's
 * remote copy on login. `matchesWon` is a monotonic counter (take the
 * larger); `unlocked` is a per-id map merged like stickers — the earlier
 * timestamp wins per id, and either side having an id is enough to keep it
 * (a raise in the merged matchesWon can't retroactively unlock an id here,
 * since achievement ids besides seven-champ depend on data this function
 * doesn't have — that re-evaluation happens via evaluateAchievements() at
 * the next recordMatch(), not during merge).
 */
export function mergeAchievements(
	local: AchievementProgress,
	remote: AchievementProgress
): AchievementProgress {
	const matchesWon = Math.max(local.matchesWon, remote.matchesWon);

	const unlocked: Record<string, string> = { ...local.unlocked };
	for (const [id, remoteUnlockedAt] of Object.entries(remote.unlocked)) {
		const localUnlockedAt = unlocked[id];
		if (!localUnlockedAt || remoteUnlockedAt < localUnlockedAt) {
			unlocked[id] = remoteUnlockedAt;
		}
	}

	return { matchesWon, unlocked };
}
