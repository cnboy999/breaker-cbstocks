// Breaker for cbStocks — deterministic policy engine.
// Ported DESIGN from the Agentware "Breaker" concept (see
// ~/workspace/earn-devpost/agentware-research.md): the LLM proposes, this
// engine disposes. It is pure and deterministic: same proposal + same rule
// file = same verdict, every time. No LLM call happens in here, no network,
// no randomness — a judge can re-run it by hand.
//
// Rules enforced (each one is a separate check, all must pass):
//  1. Geo: user region is not blocked (US / OFAC). Fail closed on unknown.
//  2. Kill switch: must be disengaged.
//  3. Allowlist: every symbol is in the user's allowlist AND in the verified
//     cbStock universe (an unverified contract address can never be traded).
//  4. Single-name cap: no holding above maxSingleWeightPct.
//  5. Sector exclusion: no holding in an excluded sector.
//  6. Weights sum: allocations + cash == 100% (tolerance 0.01).
//  7. Cash floor: cashPct >= minCashPct.
//  8. Trade size: no single line above maxTradeUsd.
//  9. Sanity: every weight >= 0; no duplicate symbols.
// 10. Provenance: every holding cites >= 1 source (official idea 2.2:
//     research must be sourced; an unsourced allocation is refused).
// 11. Cash value: cash USD must be non-negative.
// Approval gate (not a refusal): if the total trade value exceeds
// approvalThresholdUsd, a human must approve even when every rule passes.

import { getStock, TRADABLE_SYMBOLS } from './config.js';
import { isBlockedRegion, blockedReason } from './geo.js';
import type {
  CheckResult,
  KillSwitchState,
  PolicyVerdict,
  Proposal,
  RuleFile,
} from './types.js';

const WEIGHT_TOLERANCE_PCT = 0.01;

function check(rule: string, passed: boolean, detail: string): CheckResult {
  return { rule, passed, detail };
}

export function validateProposal(
  proposal: Proposal,
  rules: RuleFile,
  killSwitch: KillSwitchState,
): PolicyVerdict {
  const checks: CheckResult[] = [];

  // 1. Geo — first, before anything else.
  const geoBlocked = isBlockedRegion(rules.userRegion);
  checks.push(
    check(
      'geo.region-allowed',
      !geoBlocked,
      geoBlocked
        ? blockedReason(rules.userRegion)
        : `user region ${rules.userRegion} is allowed`,
    ),
  );

  // 2. Kill switch.
  checks.push(
    check(
      'safety.kill-switch-disengaged',
      !killSwitch.engaged,
      killSwitch.engaged
        ? `kill switch ENGAGED (${killSwitch.reason ?? 'no reason given'}) — nothing executes`
        : 'kill switch disengaged',
    ),
  );

  // 3. Allowlist + verified universe.
  const unknownSymbols = proposal.allocations.filter(
    (a) => !rules.allowlist.includes(a.symbol) || !TRADABLE_SYMBOLS.includes(a.symbol),
  );
  const unverified = proposal.allocations.filter((a) => {
    const s = getStock(a.symbol);
    return !s || !s.verified;
  });
  checks.push(
    check(
      'universe.allowlisted-and-verified',
      unknownSymbols.length === 0 && unverified.length === 0,
      unknownSymbols.length > 0
        ? `not allowlisted / not in verified universe: ${unknownSymbols.map((a) => a.symbol).join(', ')}`
        : unverified.length > 0
          ? `unverified contract address: ${unverified.map((a) => a.symbol).join(', ')}`
          : `all ${proposal.allocations.length} symbols allowlisted and verified`,
    ),
  );

  // 4. Single-name cap.
  const overCap = proposal.allocations.filter((a) => a.weightPct > rules.maxSingleWeightPct);
  checks.push(
    check(
      'limits.max-single-weight',
      overCap.length === 0,
      overCap.length > 0
        ? `over single-name cap ${rules.maxSingleWeightPct}%: ${overCap.map((a) => `${a.symbol} ${a.weightPct}%`).join(', ')}`
        : `no holding above ${rules.maxSingleWeightPct}%`,
    ),
  );

  // 5. Sector exclusion.
  const excluded = proposal.allocations.filter((a) => {
    const s = getStock(a.symbol);
    return s !== undefined && rules.excludedSectors.some((x) => x.toLowerCase() === s.sector.toLowerCase());
  });
  checks.push(
    check(
      'limits.excluded-sectors',
      excluded.length === 0,
      excluded.length > 0
        ? `excluded sector held: ${excluded.map((a) => `${a.symbol} (${getStock(a.symbol)?.sector})`).join(', ')}`
        : rules.excludedSectors.length > 0
          ? `no holdings in excluded sectors (${rules.excludedSectors.join(', ')})`
          : 'no sector exclusions configured',
    ),
  );

  // 6. Weights sum to 100%.
  const totalWeight =
    proposal.allocations.reduce((sum, a) => sum + a.weightPct, 0) + proposal.cashPct;
  checks.push(
    check(
      'math.weights-sum-100',
      Math.abs(totalWeight - 100) <= WEIGHT_TOLERANCE_PCT,
      `allocations ${proposal.allocations.reduce((s, a) => s + a.weightPct, 0)}% + cash ${proposal.cashPct}% = ${totalWeight}% (tolerance ±${WEIGHT_TOLERANCE_PCT}%)`,
    ),
  );

  // 7. Cash floor.
  checks.push(
    check(
      'limits.min-cash',
      proposal.cashPct >= rules.minCashPct,
      `cash ${proposal.cashPct}% vs minimum ${rules.minCashPct}%`,
    ),
  );

  // 8. Trade size.
  const oversized = proposal.allocations.filter((a) => a.usdValue > rules.maxTradeUsd);
  checks.push(
    check(
      'limits.max-trade-size',
      oversized.length === 0,
      oversized.length > 0
        ? `trade above $${rules.maxTradeUsd}: ${oversized.map((a) => `${a.symbol} $${a.usdValue}`).join(', ')}`
        : `no single trade above $${rules.maxTradeUsd}`,
    ),
  );

  // 9. Sanity: non-negative weights, no duplicate symbols.
  const negative = proposal.allocations.filter((a) => a.weightPct < 0 || a.usdValue < 0);
  const seen = new Set<string>();
  const dupes = proposal.allocations.filter((a) => {
    if (seen.has(a.symbol)) return true;
    seen.add(a.symbol);
    return false;
  });
  checks.push(
    check(
      'math.sane-allocations',
      negative.length === 0 && dupes.length === 0,
      negative.length > 0
        ? `negative weight/value: ${negative.map((a) => a.symbol).join(', ')}`
        : dupes.length > 0
          ? `duplicate symbol: ${[...new Set(dupes.map((a) => a.symbol))].join(', ')}`
          : 'weights non-negative, no duplicates',
    ),
  );

  // 10. Provenance: every holding cites at least one source.
  const unsourced = proposal.allocations.filter((a) => a.sources.length === 0);
  checks.push(
    check(
      'research.every-holding-sourced',
      unsourced.length === 0,
      unsourced.length > 0
        ? `holdings with no cited source: ${unsourced.map((a) => a.symbol).join(', ')}`
        : 'every holding cites at least one source',
    ),
  );

  // 11. Cash value non-negative.
  const cashUsd = (proposal.cashPct / 100) * proposal.portfolioUsd;
  checks.push(
    check('math.cash-non-negative', cashUsd >= 0, `cash $${cashUsd.toFixed(2)}`),
  );

  const violations = checks.filter((c) => !c.passed).map((c) => `[${c.rule}] ${c.detail}`);
  const approved = violations.length === 0;

  // Approval gate: total trade value above the threshold needs a human,
  // even when every rule passes.
  const totalTradeUsd = proposal.allocations.reduce((s, a) => s + a.usdValue, 0);
  const needsHumanApproval = approved && totalTradeUsd > rules.approvalThresholdUsd;

  return {
    approved,
    checks,
    violations,
    needsHumanApproval,
    approvalReason: needsHumanApproval
      ? `total trade value $${totalTradeUsd.toFixed(2)} exceeds human-approval threshold $${rules.approvalThresholdUsd}`
      : null,
  };
}
