import type { SupabaseConfig } from '../platform';

/**
 * Calls Supabase's GoTrue admin API directly (plain fetch, same reasoning as
 * client.ts's PostgREST calls — one endpoint isn't worth the SDK) to delete
 * the auth user outright. Every other table with personal data (profiles,
 * match_history_entries, stickers, achievements, unlocked_achievements)
 * references auth.users(id) with `on delete cascade` (see
 * supabase/migrations/20260812150000_account_sync.sql and
 * 20260814140000_achievements_v2.sql), so this one call is enough to erase
 * the whole account — nothing else needs deleting separately.
 */
export async function deleteAuthUser(config: SupabaseConfig, userId: string): Promise<void> {
	const res = await fetch(`${config.url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
		method: 'DELETE',
		headers: {
			apikey: config.serviceRoleKey,
			Authorization: `Bearer ${config.serviceRoleKey}`
		}
	});
	if (!res.ok) {
		throw new Error(`Failed to delete account: ${res.status}`);
	}
}
