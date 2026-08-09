import { FORMULA_VERSION } from '$lib/ratingEngine/version';

// Raw Jolpica payloads — no formula version, this is upstream data, not a computation.
export const jolpicaSeasonKey = (year: number) => `jolpica:season:${year}`;

// Computed ratings derived from a season bundle — versioned so bumping
// FORMULA_VERSION starts writing fresh keys automatically, no manual invalidation.
export const ratingSeasonKey = (year: number) => `ratings:v${FORMULA_VERSION}:season:${year}`;

export const dailyChallengeKey = (isoDate: string) => `daily:v${FORMULA_VERSION}:${isoDate}`;
