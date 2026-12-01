// Breaker for cbStocks — geo restriction.
// HARD RULE (competition form conditions, verified 2026-11-29):
//   "Any projects that enable trading for U.S. users are not in scope."
// This product must NOT enable trading for U.S. users. The policy engine
// refuses any proposal whose user region is blocked, before any other check.
//
// The skeleton takes the region from the user's own config (self-declared).
// Before any live use, the region must be verified properly (IP + account
// checks) — a self-declared value is NOT a compliance control, and this file
// says so. Never weaken this list to "grow traction".

/** Regions this product does not serve, by ISO 3166-1 alpha-2 code. */
export const BLOCKED_REGIONS: ReadonlySet<string> = new Set([
  'US', // United States — competition out-of-scope + cbStocks unavailable to US users
]);

/** OFAC-sanctioned regions are also out of scope (competition rules §4).
 *  The list below is a skeleton placeholder — it must be replaced with the
 *  live OFAC list before any public launch. It is NOT complete. */
export const OFAC_SANCTIONED_PLACEHOLDER: ReadonlySet<string> = new Set([
  'CU', 'IR', 'KP', 'SY', 'RU', // PLACEHOLDER — verify against the live OFAC list
]);

export function isBlockedRegion(region: string | undefined | null): boolean {
  if (!region) return true; // unknown region = refused. Fail closed.
  const code = region.trim().toUpperCase();
  return BLOCKED_REGIONS.has(code) || OFAC_SANCTIONED_PLACEHOLDER.has(code);
}

export function blockedReason(region: string | undefined | null): string {
  if (!region) return 'user region is unknown — refusing (fail closed)';
  const code = region.trim().toUpperCase();
  if (BLOCKED_REGIONS.has(code)) {
    return `user region ${code} is blocked: this product does not enable trading for U.S. users (competition out-of-scope)`;
  }
  if (OFAC_SANCTIONED_PLACEHOLDER.has(code)) {
    return `user region ${code} is OFAC-sanctioned (competition rules §4)`;
  }
  return '';
}
