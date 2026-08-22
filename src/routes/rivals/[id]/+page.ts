import { error } from '@sveltejs/kit';
import type { GridSlot } from '$lib/server/pool/types';
import type { PlayerStatus } from '$lib/server/supabase/client';
import type { PageLoad } from './$types';

export interface ChallengePlayer {
	playerName: string;
	status: PlayerStatus;
}

export interface ChallengeInfo {
	challenge: {
		id: string;
		seed: number;
		mode: 1 | 2;
		budget_cap: boolean;
		expires_at: string;
		join_deadline: string;
	};
	players: ChallengePlayer[];
	locked: boolean;
	finalGrid?: GridSlot[];
}

export const load: PageLoad = async ({ params, fetch }) => {
	const res = await fetch(`/api/rivals/${params.id}`);
	if (!res.ok) {
		const body = (await res.json().catch(() => null)) as { message?: string } | null;
		error(res.status, body?.message ?? 'Failed to load this challenge');
	}
	const info = (await res.json()) as ChallengeInfo;
	return { challengeId: params.id, info };
};
