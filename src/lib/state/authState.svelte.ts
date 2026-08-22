import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { matchHistoryState } from './matchHistoryState.svelte';
import { stickerAlbumState } from './stickerAlbumState.svelte';
import { profileState } from './profileState.svelte';

class AuthState {
	session = $state<Session | null>(null);
	user = $state<User | null>(null);
	supabase = $state<SupabaseClient | null>(null);

	isLoggedIn = $derived(this.user !== null);

	// Guards the account merge (see matchHistoryState/stickerAlbumState
	// mergeFromRemote) to run once per actual logged-out→logged-in
	// transition, not once per page load or token refresh — keyed off the
	// resolved user id rather than a specific onAuthStateChange event name.
	#lastSyncedUserId: string | null = null;

	setFromLayout(data: {
		session: Session | null;
		user: User | null;
		supabase: SupabaseClient | null;
	}) {
		this.session = data.session;
		this.user = data.user;
		this.supabase = data.supabase;

		if (data.user && this.#lastSyncedUserId !== data.user.id) {
			this.#lastSyncedUserId = data.user.id;
			void this.#runAccountSync();
		} else if (!data.user) {
			this.#lastSyncedUserId = null;
			profileState.reset();
		}
	}

	async signOut() {
		await this.supabase?.auth.signOut();
		profileState.reset();
	}

	async #runAccountSync() {
		if (!this.supabase) return;
		await Promise.all([
			matchHistoryState.mergeFromRemote(this.supabase),
			stickerAlbumState.mergeFromRemote(this.supabase)
		]);
	}
}

export const authState = new AuthState();
