import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export interface ChallengeResult {
	player_name: string;
	best_driver_position: number | null;
	best_constructor_position: number | null;
}

export interface ChallengeInfo {
	challenge: {
		id: string;
		seed: number;
		mode: 1 | 2;
		budget_cap: boolean;
		expires_at: string;
	};
	results: ChallengeResult[];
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
