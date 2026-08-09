// Bump whenever a rating/cost formula changes. Cache keys embed this so old
// cached computations simply age out via TTL instead of needing migration.
export const FORMULA_VERSION = 2;
