import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';
import type { Sticker } from './stickers';

export type AchievementRarity = 'common' | 'rare' | 'legendary';

export interface AchievementDef {
	id: string;
	name: string;
	description: string;
	rarity: AchievementRarity;
}

export const SEVEN_CHAMP_TARGET = 7;
export const WIN_STREAK_TARGET = 5;

// Every decade that's actually appeared in real F1 history so far —
// "Every Era" only counts as complete once a sticker exists from each.
const ALL_DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export const ACHIEVEMENTS: AchievementDef[] = [
	// Common — early-game, low bar.
	{
		id: 'first-win',
		name: 'First Blood',
		description: 'Win your first mini-season.',
		rarity: 'common'
	},
	{
		id: 'first-sticker',
		name: 'Welcome to the Album',
		description: 'Collect your first sticker.',
		rarity: 'common'
	},
	{
		id: 'five-seasons',
		name: 'Regular',
		description: 'Complete 5 mini-seasons.',
		rarity: 'common'
	},
	{
		id: 'both-modes',
		name: 'Two Ways to Play',
		description: 'Win at least once in both Skill Duel and Garage Build.',
		rarity: 'common'
	},
	{
		id: 'collector-10',
		name: 'Getting Started',
		description: 'Collect 10 stickers.',
		rarity: 'common'
	},

	// Rare — needs real breadth or a specific hard result.
	{
		id: 'collector-50',
		name: 'Serious Collector',
		description: 'Collect 50 stickers.',
		rarity: 'rare'
	},
	{
		id: 'all-decades',
		name: 'Every Era',
		description: 'Own a sticker from every decade, 1950s through 2020s.',
		rarity: 'rare'
	},
	{
		id: 'legend-puller',
		name: 'Elite Pull',
		description: 'Collect a 90+ rated sticker.',
		rarity: 'rare'
	},
	{
		id: 'time-traveler',
		name: 'Time Traveler',
		description: 'Collect a rare cross-era variant sticker.',
		rarity: 'rare'
	},
	{
		id: 'budget-boss',
		name: 'Budget Boss',
		description: 'Win a mini-season with Budget Cap enabled.',
		rarity: 'rare'
	},
	{
		id: 'grand-slam',
		name: 'Grand Slam',
		description: "Win both the Drivers' and Constructors' titles in the same mini-season.",
		rarity: 'rare'
	},

	// Legendary — the real grind.
	{
		id: 'win-streak-5',
		name: 'On a Roll',
		description: `Win ${WIN_STREAK_TARGET} mini-seasons in a row.`,
		rarity: 'legendary'
	},
	{
		id: 'seven-champ',
		name: 'Seven Champ',
		description: `Win ${SEVEN_CHAMP_TARGET} mini-seasons total.`,
		rarity: 'legendary'
	},
	{
		id: 'century-club',
		name: 'Century Club',
		description: 'Collect 100 stickers.',
		rarity: 'legendary'
	}
];

export interface AchievementStats {
	matchesWon: number;
	entries: AlbumEntry[];
	stickers: Record<string, Sticker>;
}

/** How many of the most recent entries (entries is newest-first) were won,
 *  counting from the front until the first loss. */
function currentWinStreak(entries: AlbumEntry[]): number {
	let streak = 0;
	for (const entry of entries) {
		if (!entry.won) break;
		streak++;
	}
	return streak;
}

/**
 * Recomputes the full set of achievement ids that should be unlocked given
 * the player's current state — not incremental, so adding a new achievement
 * never needs matching "did this just happen" plumbing at the call site.
 */
export function evaluateAchievements(stats: AchievementStats): Set<string> {
	const unlocked = new Set<string>();
	const stickerList = Object.values(stats.stickers);
	const wonEntries = stats.entries.filter((e) => e.won);

	if (wonEntries.length >= 1) unlocked.add('first-win');
	if (stickerList.length >= 1) unlocked.add('first-sticker');
	if (stats.entries.length >= 5) unlocked.add('five-seasons');
	if (wonEntries.some((e) => e.mode === 1) && wonEntries.some((e) => e.mode === 2)) {
		unlocked.add('both-modes');
	}
	if (stickerList.length >= 10) unlocked.add('collector-10');
	if (stickerList.length >= 50) unlocked.add('collector-50');
	if (ALL_DECADES.every((decade) => stickerList.some((s) => s.decade === decade))) {
		unlocked.add('all-decades');
	}
	if (stickerList.some((s) => s.tier === 'elite')) unlocked.add('legend-puller');
	if (stickerList.some((s) => s.rareVariant)) unlocked.add('time-traveler');
	if (wonEntries.some((e) => e.budgetCapEnabled)) unlocked.add('budget-boss');
	if (wonEntries.some((e) => e.bestDriverPosition === 1 && e.bestConstructorPosition === 1)) {
		unlocked.add('grand-slam');
	}
	if (currentWinStreak(stats.entries) >= WIN_STREAK_TARGET) unlocked.add('win-streak-5');
	if (stats.matchesWon >= SEVEN_CHAMP_TARGET) unlocked.add('seven-champ');
	if (stickerList.length >= 100) unlocked.add('century-club');

	return unlocked;
}
