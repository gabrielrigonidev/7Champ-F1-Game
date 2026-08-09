import { loadJSON, saveJSON } from '$lib/persist/localStorage';
import { comboRarityScore, didWinMatch, isRareCombo, type ComboPick } from '$lib/album/rarity';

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
}

export interface AchievementProgress {
	matchesWon: number;
	sevenChampUnlocked: boolean;
}

const ALBUM_KEY = 'album';
const ACHIEVEMENTS_KEY = 'achievements';
export const SEVEN_CHAMP_TARGET = 7;

// Keeps localStorage bounded — nobody scrolls past a few hundred past
// matches anyway, and the achievement counter below tracks wins independently
// of how much history is actually kept.
const MAX_HISTORY_ENTRIES = 300;

class MatchHistoryState {
	entries = $state<AlbumEntry[]>(loadJSON(ALBUM_KEY, []));
	achievements = $state<AchievementProgress>(
		loadJSON(ACHIEVEMENTS_KEY, { matchesWon: 0, sevenChampUnlocked: false })
	);

	recordMatch(params: {
		mode: 1 | 2;
		picks: AlbumPick[];
		bestDriverPosition: number | null;
		bestConstructorPosition: number | null;
	}) {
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
			rare: isRareCombo(rarityScore)
		};

		this.entries = [entry, ...this.entries].slice(0, MAX_HISTORY_ENTRIES);
		saveJSON(ALBUM_KEY, this.entries);

		if (won) {
			const matchesWon = this.achievements.matchesWon + 1;
			const sevenChampUnlocked =
				this.achievements.sevenChampUnlocked || matchesWon >= SEVEN_CHAMP_TARGET;
			this.achievements = { matchesWon, sevenChampUnlocked };
			saveJSON(ACHIEVEMENTS_KEY, this.achievements);
		}
	}
}

export const matchHistoryState = new MatchHistoryState();
