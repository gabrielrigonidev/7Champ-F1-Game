import type { SupabaseClient } from '@supabase/supabase-js';

export interface Profile {
	username: string;
	country: string;
}

// Row shape of the `profiles` table (supabase/migrations/*_profiles.sql).
interface ProfileRow {
	username: string;
	country: string;
}

function fromRow(row: ProfileRow): Profile {
	return { username: row.username, country: row.country };
}

class ProfileState {
	profile = $state<Profile | null>(null);
	loading = $state(false);
	saving = $state(false);

	/** Fetches the signed-in user's profile row, if one exists yet. */
	async load(supabase: SupabaseClient) {
		this.loading = true;
		const { data, error } = await supabase
			.from('profiles')
			.select('username, country')
			.maybeSingle();
		this.loading = false;
		if (error) {
			console.error('profile fetch failed', error);
			return;
		}
		this.profile = data ? fromRow(data as ProfileRow) : null;
	}

	/** Upserts the signed-in user's profile row. Returns whether it succeeded. */
	async save(supabase: SupabaseClient, username: string, country: string): Promise<boolean> {
		this.saving = true;
		const { error } = await supabase
			.from('profiles')
			.upsert({ username, country, updated_at: new Date().toISOString() });
		this.saving = false;
		if (error) {
			console.error('profile save failed', error);
			return false;
		}
		this.profile = { username, country };
		return true;
	}

	/** Clears any loaded profile — call on sign-out so a later sign-in doesn't
	 *  briefly flash the previous account's data before load() resolves. */
	reset() {
		this.profile = null;
	}
}

export const profileState = new ProfileState();
