import type { Sticker } from './stickers';

export interface StickerMergeResult {
	/** Local-only stickers, or local copies that resolved earlier than the
	 * remote's — upsert these (remote already has the row in the latter case). */
	toUpsertRemote: Sticker[];
	/** The reconciled collection both sides should end up holding. */
	merged: Record<string, Sticker>;
}

/**
 * Reconciles a device's local sticker collection against an account's remote
 * copy on login. Same entity collected on both sides keeps whichever
 * firstCollectedAt is earlier — collection date is the only field that can
 * differ between two copies of "the same" sticker.
 */
export function mergeStickers(
	local: Record<string, Sticker>,
	remote: Record<string, Sticker>
): StickerMergeResult {
	const merged: Record<string, Sticker> = { ...remote };
	const toUpsertRemote: Sticker[] = [];

	for (const [key, localSticker] of Object.entries(local)) {
		const remoteSticker = remote[key];
		if (!remoteSticker) {
			merged[key] = localSticker;
			toUpsertRemote.push(localSticker);
			continue;
		}
		if (localSticker.firstCollectedAt < remoteSticker.firstCollectedAt) {
			merged[key] = localSticker;
			toUpsertRemote.push(localSticker);
		}
	}

	return { toUpsertRemote, merged };
}
