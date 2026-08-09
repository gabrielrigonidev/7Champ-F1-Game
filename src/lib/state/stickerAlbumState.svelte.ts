import { loadJSON, saveJSON } from '$lib/persist/localStorage';
import {
	buildStickersForPick,
	stickerKey,
	type Sticker,
	type StickerPick
} from '$lib/album/stickers';

const STICKERS_KEY = 'stickers';
const TUTORIAL_SEEN_KEY = 'albumTutorialSeen';

class StickerAlbumState {
	stickers = $state<Record<string, Sticker>>(loadJSON(STICKERS_KEY, {}));
	/** Whether the player has already been shown the growl-toast tutorial on /album. */
	hasSeenTutorial = $state<boolean>(loadJSON(TUTORIAL_SEEN_KEY, false));

	markTutorialSeen() {
		if (this.hasSeenTutorial) return;
		this.hasSeenTutorial = true;
		saveJSON(TUTORIAL_SEEN_KEY, true);
	}

	/**
	 * First collection wins per driver/team — a later pull of an already-owned
	 * entity (even a rarer one) doesn't create a duplicate or upgrade the
	 * existing sticker.
	 */
	recordMatch(picks: StickerPick[]) {
		const now = new Date().toISOString();
		const next = { ...this.stickers };
		let changed = false;

		for (const pick of picks) {
			for (const sticker of buildStickersForPick(pick, now)) {
				const key = stickerKey(sticker.kind, sticker.entityId);
				if (next[key]) continue;
				next[key] = sticker;
				changed = true;
			}
		}

		if (changed) {
			this.stickers = next;
			saveJSON(STICKERS_KEY, this.stickers);
		}
	}
}

export const stickerAlbumState = new StickerAlbumState();
