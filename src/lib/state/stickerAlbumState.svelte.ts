import type { SupabaseClient } from '@supabase/supabase-js';
import { loadJSON, saveJSON } from '$lib/persist/localStorage';
import {
	buildStickersForPick,
	stickerKey,
	type Sticker,
	type StickerPick
} from '$lib/album/stickers';
import { mergeStickers } from '$lib/album/mergeStickers';

const STICKERS_KEY = 'stickers';
const TUTORIAL_SEEN_KEY = 'albumTutorialSeen';

// Row shape of the `stickers` table (supabase/migrations/*_account_sync.sql)
// — snake_case columns, everything else identical to Sticker.
interface StickerRow {
	kind: Sticker['kind'];
	entity_id: string;
	label: string;
	decade: number;
	tier: Sticker['tier'];
	rare_variant: boolean;
	first_collected_at: string;
	source_year: number;
	nationality: string;
	rating: number;
	season_wins: number;
	season_points: number;
	season_position: number;
}

function toRow(sticker: Sticker): StickerRow {
	return {
		kind: sticker.kind,
		entity_id: sticker.entityId,
		label: sticker.label,
		decade: sticker.decade,
		tier: sticker.tier,
		rare_variant: sticker.rareVariant,
		first_collected_at: sticker.firstCollectedAt,
		// The DB columns are NOT NULL — a legacy sticker with an unknown value
		// (see normalizeSticker) uploads its decade/0/'' as the closest honest
		// stand-in, same defaults the migration itself backfilled existing rows with.
		source_year: sticker.sourceYear ?? sticker.decade,
		nationality: sticker.nationality,
		rating: sticker.rating ?? 0,
		season_wins: sticker.seasonWins ?? 0,
		season_points: sticker.seasonPoints ?? 0,
		season_position: sticker.seasonPosition ?? 0
	};
}

function fromRow(row: StickerRow): Sticker {
	return normalizeSticker({
		kind: row.kind,
		entityId: row.entity_id,
		label: row.label,
		decade: row.decade,
		tier: row.tier,
		rareVariant: row.rare_variant,
		firstCollectedAt: row.first_collected_at,
		sourceYear: row.source_year,
		nationality: row.nationality,
		rating: row.rating,
		seasonWins: row.season_wins,
		seasonPoints: row.season_points,
		seasonPosition: row.season_position
	});
}

/** Backfills stickers collected before sourceYear/nationality/rating/season*
 *  existed (either from an old localStorage blob, or a remote row read
 *  before the sticker_detail_fields migration has run) so the detail modal
 *  never renders `undefined`. Missing stats stay `null` — genuinely
 *  unrecoverable, so left explicitly unknown rather than faked as 0. */
function normalizeSticker(sticker: Sticker): Sticker {
	return {
		...sticker,
		sourceYear: sticker.sourceYear ?? null,
		nationality: sticker.nationality ?? '',
		rating: sticker.rating ?? null,
		seasonWins: sticker.seasonWins ?? null,
		seasonPoints: sticker.seasonPoints ?? null,
		seasonPosition: sticker.seasonPosition ?? null
	};
}

function normalizeStickers(raw: Record<string, Sticker>): Record<string, Sticker> {
	const result: Record<string, Sticker> = {};
	for (const [key, sticker] of Object.entries(raw)) {
		result[key] = normalizeSticker(sticker);
	}
	return result;
}

class StickerAlbumState {
	stickers = $state<Record<string, Sticker>>(normalizeStickers(loadJSON(STICKERS_KEY, {})));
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
	recordMatch(picks: StickerPick[], supabase: SupabaseClient | null = null) {
		const now = new Date().toISOString();
		const next = { ...this.stickers };
		const newlyCollected: Sticker[] = [];

		for (const pick of picks) {
			for (const sticker of buildStickersForPick(pick, now)) {
				const key = stickerKey(sticker.kind, sticker.entityId);
				if (next[key]) continue;
				next[key] = sticker;
				newlyCollected.push(sticker);
			}
		}

		if (newlyCollected.length > 0) {
			this.stickers = next;
			saveJSON(STICKERS_KEY, this.stickers);
			if (supabase) void this.#writeThrough(newlyCollected, supabase);
		}
	}

	/** Best-effort remote mirror of just-collected stickers — localStorage
	 * above is already the durable write, this never blocks or fails it. */
	async #writeThrough(newlyCollected: Sticker[], supabase: SupabaseClient) {
		const { error } = await supabase.from('stickers').insert(newlyCollected.map(toRow));
		if (error) console.error('sticker sync failed', error);
	}

	/** Runs once per sign-in (see authState.svelte.ts): pulls the account's
	 * remote collection, reconciles with whatever this device already has
	 * locally (earliest firstCollectedAt wins per entity), uploads/updates
	 * anything remote is missing or has a later timestamp for, and adopts
	 * the merged result as the new local state. */
	async mergeFromRemote(supabase: SupabaseClient) {
		const { data: remoteRows, error: fetchError } = await supabase.from('stickers').select('*');
		if (fetchError) {
			console.error('sticker fetch failed', fetchError);
			return;
		}

		const remote: Record<string, Sticker> = {};
		for (const row of (remoteRows ?? []) as StickerRow[]) {
			const sticker = fromRow(row);
			remote[stickerKey(sticker.kind, sticker.entityId)] = sticker;
		}

		const { toUpsertRemote, merged } = mergeStickers(this.stickers, remote);

		if (toUpsertRemote.length > 0) {
			const { error: upsertError } = await supabase
				.from('stickers')
				.upsert(toUpsertRemote.map(toRow));
			if (upsertError) console.error('sticker upload failed', upsertError);
		}

		this.stickers = merged;
		saveJSON(STICKERS_KEY, this.stickers);
	}
}

export const stickerAlbumState = new StickerAlbumState();
