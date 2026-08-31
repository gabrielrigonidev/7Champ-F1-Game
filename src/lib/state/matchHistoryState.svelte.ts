import type { SupabaseClient } from '@supabase/supabase-js';
import { loadJSON, saveJSON } from '$lib/persist/localStorage';
import { comboRarityScore, didWinMatch, isRareCombo, type ComboPick } from '$lib/album/rarity';
import { mergeMatchHistoryEntries } from '$lib/album/mergeMatchHistory';
import { mergeAchievements } from '$lib/album/mergeAchievements';
import { ACHIEVEMENTS, evaluateAchievements, type AchievementDef } from '$lib/album/achievements';
import type { Sticker } from '$lib/album/stickers';

export interface AlbumPick extends ComboPick {
	driverLabel: string;
	driverNationality: string;
	carName: string;
}

export interface AlbumEntry {
	id: string;
	completedAt: string;
	mode: 1 | 2;
	picks: AlbumPick[];
	won: boolean;
	bestDriverPosition: number | null;
	bestConstructorPosition: number | null;
	rarityScore: number;
	rare: boolean;
	budgetCapEnabled: boolean;
	isGridRivals: boolean;
}

export interface AchievementProgress {
	matchesWon: number;
	/** achievementId -> ISO timestamp of when it unlocked. */
	unlocked: Record<string, string>;
}

const ALBUM_KEY = 'album';
const ACHIEVEMENTS_KEY = 'achievements';

// Keeps localStorage bounded — nobody scrolls past a few hundred past
// matches anyway, and the achievement counter below tracks wins independently
// of how much history is actually kept.
const MAX_HISTORY_ENTRIES = 300;

// Row shape of the `match_history_entries` table (supabase/migrations/*_account_sync.sql)
// — snake_case columns, everything else identical to AlbumEntry.
interface MatchHistoryRow {
	id: string;
	completed_at: string;
	mode: 1 | 2;
	picks: AlbumPick[];
	won: boolean;
	best_driver_position: number | null;
	best_constructor_position: number | null;
	rarity_score: number;
	rare: boolean;
	budget_cap_enabled: boolean;
	is_grid_rivals: boolean;
}

function toRow(entry: AlbumEntry): MatchHistoryRow {
	return {
		id: entry.id,
		completed_at: entry.completedAt,
		mode: entry.mode,
		picks: entry.picks,
		won: entry.won,
		best_driver_position: entry.bestDriverPosition,
		best_constructor_position: entry.bestConstructorPosition,
		rarity_score: entry.rarityScore,
		rare: entry.rare,
		budget_cap_enabled: entry.budgetCapEnabled,
		is_grid_rivals: entry.isGridRivals
	};
}

function fromRow(row: MatchHistoryRow): AlbumEntry {
	return {
		id: row.id,
		completedAt: row.completed_at,
		mode: row.mode,
		picks: row.picks,
		won: row.won,
		bestDriverPosition: row.best_driver_position,
		bestConstructorPosition: row.best_constructor_position,
		rarityScore: row.rarity_score,
		rare: row.rare,
		budgetCapEnabled: row.budget_cap_enabled,
		isGridRivals: row.is_grid_rivals
	};
}

// Row shape of the `unlocked_achievements` table (supabase/migrations/*_achievements_v2.sql).
interface UnlockedAchievementRow {
	achievement_id: string;
	unlocked_at: string;
}

class MatchHistoryState {
	entries = $state<AlbumEntry[]>(loadJSON(ALBUM_KEY, []));
	achievements = $state<AchievementProgress>(
		loadJSON(ACHIEVEMENTS_KEY, { matchesWon: 0, unlocked: {} })
	);

	recordMatch(
		params: {
			mode: 1 | 2;
			picks: AlbumPick[];
			bestDriverPosition: number | null;
			bestConstructorPosition: number | null;
			budgetCapEnabled: boolean;
			isGridRivals: boolean;
		},
		supabase: SupabaseClient | null = null
	) {
		const rarityScore = comboRarityScore(params.picks);
		const won = didWinMatch(params.bestDriverPosition, params.bestConstructorPosition);

		const entry: AlbumEntry = {
			id: crypto.randomUUID(),
			completedAt: new Date().toISOString(),
			mode: params.mode,
			picks: params.picks,
			won,
			bestDriverPosition: params.bestDriverPosition,
			bestConstructorPosition: params.bestConstructorPosition,
			rarityScore,
			rare: isRareCombo(rarityScore),
			budgetCapEnabled: params.budgetCapEnabled,
			isGridRivals: params.isGridRivals
		};

		this.entries = [entry, ...this.entries].slice(0, MAX_HISTORY_ENTRIES);
		saveJSON(ALBUM_KEY, this.entries);

		if (won) {
			this.achievements = {
				...this.achievements,
				matchesWon: this.achievements.matchesWon + 1
			};
			saveJSON(ACHIEVEMENTS_KEY, this.achievements);
		}

		if (supabase) void this.#writeThrough(entry, supabase);
	}

	/** Best-effort remote mirror of a just-recorded entry — localStorage above
	 * is already the durable write, this never blocks or fails it. */
	async #writeThrough(entry: AlbumEntry, supabase: SupabaseClient) {
		const { error: insertError } = await supabase
			.from('match_history_entries')
			.insert(toRow(entry));
		if (insertError) console.error('match history sync failed', insertError);

		const { error: achievementsError } = await supabase
			.from('achievements')
			.upsert(toAchievementsRow(this.achievements));
		if (achievementsError) console.error('achievements sync failed', achievementsError);
	}

	/** Recomputes the full achievement set against the current history +
	 * sticker collection, persists any newly-unlocked ones, and returns them
	 * so the caller (matchState) can show a toast per new unlock. Called once
	 * a completed match's history entry and stickers are both already
	 * recorded, so this sees the fresh combined state. */
	recomputeAchievements(
		stickers: Record<string, Sticker>,
		supabase: SupabaseClient | null = null
	): AchievementDef[] {
		const unlockedIds = evaluateAchievements({
			matchesWon: this.achievements.matchesWon,
			entries: this.entries,
			stickers
		});

		const newlyUnlocked = ACHIEVEMENTS.filter(
			(def) => unlockedIds.has(def.id) && !this.achievements.unlocked[def.id]
		);
		if (newlyUnlocked.length === 0) return [];

		const now = new Date().toISOString();
		const nextUnlocked = { ...this.achievements.unlocked };
		for (const def of newlyUnlocked) nextUnlocked[def.id] = now;
		this.achievements = { ...this.achievements, unlocked: nextUnlocked };
		saveJSON(ACHIEVEMENTS_KEY, this.achievements);

		if (supabase) void this.#writeThroughAchievements(newlyUnlocked, now, supabase);

		return newlyUnlocked;
	}

	async #writeThroughAchievements(
		newlyUnlocked: AchievementDef[],
		unlockedAt: string,
		supabase: SupabaseClient
	) {
		const { error: insertError } = await supabase.from('unlocked_achievements').insert(
			newlyUnlocked.map((def) => ({
				achievement_id: def.id,
				unlocked_at: unlockedAt
			}))
		);
		if (insertError) console.error('achievement unlock sync failed', insertError);

		const { error: achievementsError } = await supabase
			.from('achievements')
			.upsert(toAchievementsRow(this.achievements));
		if (achievementsError) console.error('achievements sync failed', achievementsError);
	}

	/** Runs once per sign-in (see authState.svelte.ts): pulls the account's
	 * remote history/achievements, reconciles with whatever this device
	 * already has locally, uploads anything remote is missing, and adopts
	 * the merged result as the new local state. */
	async mergeFromRemote(supabase: SupabaseClient) {
		const { data: remoteRows, error: fetchError } = await supabase
			.from('match_history_entries')
			.select('*');
		if (fetchError) {
			console.error('match history fetch failed', fetchError);
			return;
		}

		const remoteEntries = ((remoteRows ?? []) as MatchHistoryRow[]).map(fromRow);
		const { toInsertRemote, merged } = mergeMatchHistoryEntries(this.entries, remoteEntries);

		if (toInsertRemote.length > 0) {
			const { error: insertError } = await supabase
				.from('match_history_entries')
				.insert(toInsertRemote.map(toRow));
			if (insertError) console.error('match history upload failed', insertError);
		}

		this.entries = merged;
		saveJSON(ALBUM_KEY, this.entries);

		const { data: remoteAchievements, error: achievementsFetchError } = await supabase
			.from('achievements')
			.select('matches_won')
			.maybeSingle();
		if (achievementsFetchError) {
			console.error('achievements fetch failed', achievementsFetchError);
			return;
		}

		const { data: remoteUnlockedRows, error: unlockedFetchError } = await supabase
			.from('unlocked_achievements')
			.select('achievement_id, unlocked_at');
		if (unlockedFetchError) {
			console.error('achievement unlocks fetch failed', unlockedFetchError);
			return;
		}

		const remoteUnlocked: Record<string, string> = {};
		for (const row of (remoteUnlockedRows ?? []) as UnlockedAchievementRow[]) {
			remoteUnlocked[row.achievement_id] = row.unlocked_at;
		}

		const mergedAchievements = mergeAchievements(this.achievements, {
			matchesWon: remoteAchievements?.matches_won ?? 0,
			unlocked: remoteUnlocked
		});
		this.achievements = mergedAchievements;
		saveJSON(ACHIEVEMENTS_KEY, this.achievements);

		const toUpsertUnlocked = Object.entries(mergedAchievements.unlocked).filter(
			([id, unlockedAt]) => remoteUnlocked[id] !== unlockedAt
		);
		if (toUpsertUnlocked.length > 0) {
			const { error: upsertUnlockedError } = await supabase.from('unlocked_achievements').upsert(
				toUpsertUnlocked.map(([achievement_id, unlocked_at]) => ({
					achievement_id,
					unlocked_at
				}))
			);
			if (upsertUnlockedError)
				console.error('achievement unlocks upload failed', upsertUnlockedError);
		}

		const { error: upsertError } = await supabase
			.from('achievements')
			.upsert(toAchievementsRow(mergedAchievements));
		if (upsertError) console.error('achievements upload failed', upsertError);
	}
}

function toAchievementsRow(achievements: AchievementProgress) {
	return {
		matches_won: achievements.matchesWon,
		// Deprecated column, kept in sync for backward compatibility only —
		// the client reads unlocked_achievements as the source of truth now.
		seven_champ_unlocked: achievements.unlocked['seven-champ'] !== undefined
	};
}

export const matchHistoryState = new MatchHistoryState();
