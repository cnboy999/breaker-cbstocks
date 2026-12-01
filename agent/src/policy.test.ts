// Breaker for cbStocks — policy engine tests.
// Run: `npm test` (from agent/) — Node's built-in test runner, no dependencies.
// Each test is a refusal the product MUST be able to demonstrate on video:
// the agent proposing something wrong, and the engine saying no, with a reason.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProposal } from './policy.js';
import { DEFAULT_RULES } from './mock-data.js';
import type { Proposal, RuleFile } from './types.js';

const KILL_OFF = { engaged: false, reason: null, engagedAt: null, engagedBy: null };

function baseProposal(overrides: Partial<Proposal> = {}): Proposal {
  return {
    id: 'prop-test',
    createdAt: '2026-11-29T00:00:00.000Z',
    brief: 'test brief',
    allocations: [
      {
        symbol: 'NVDAc',
        weightPct: 20,
        usdValue: 200,
        rationale: 'test',
        sources: [{ label: 'test', url: 'mock://test', retrievedAt: '2026-11-29T00:00:00.000Z' }],
        claims: [{ kind: 'fact', text: 'test' }],
      },
      {
        symbol: 'AAPLc',
        weightPct: 20,
        usdValue: 200,
        rationale: 'test',
        sources: [{ label: 'test', url: 'mock://test', retrievedAt: '2026-11-29T00:00:00.000Z' }],
        claims: [{ kind: 'fact', text: 'test' }],
      },
    ],
    cashPct: 60,
    portfolioUsd: 1000,
    tradeOffs: [],
    unmetRequests: [],
    ...overrides,
  };
}

function rules(overrides: Partial<RuleFile> = {}): RuleFile {
  return { ...DEFAULT_RULES, ...overrides };
}

test('clean proposal passes all checks', () => {
  const v = validateProposal(baseProposal(), rules({ approvalThresholdUsd: 10000 }), KILL_OFF);
  assert.equal(v.approved, true);
  assert.deepEqual(v.violations, []);
  assert.equal(v.needsHumanApproval, false);
});

test('single-name cap breach is refused', () => {
  const p = baseProposal();
  p.allocations[0].weightPct = 25; // cap is 20
  p.cashPct = 55; // keep the sum at 100
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('max-single-weight')));
});

test('excluded sector is refused (Tobacco)', () => {
  // TSLAc is Automotive, not Tobacco — so simulate the sector rule by
  // excluding Technology and proposing NVDAc (Technology).
  const v = validateProposal(baseProposal(), rules({ excludedSectors: ['Technology'] }), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('excluded-sectors')));
});

test('cash below the floor is refused', () => {
  const p = baseProposal({ cashPct: 5 }); // floor is 10; sum becomes 45+5=50, also fails sum
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('min-cash')));
});

test('weights not summing to 100 are refused', () => {
  const p = baseProposal({ cashPct: 50 }); // 40 + 50 = 90
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('weights-sum-100')));
});

test('unverified / non-allowlisted symbol is refused', () => {
  const p = baseProposal();
  p.allocations[0].symbol = 'FAKEc';
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('allowlisted-and-verified')));
});

test('unsourced holding is refused', () => {
  const p = baseProposal();
  p.allocations[0].sources = [];
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('every-holding-sourced')));
});

test('US user region is refused', () => {
  const v = validateProposal(baseProposal(), rules({ userRegion: 'US' }), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('geo.region-allowed')));
});

test('unknown region fails closed', () => {
  const v = validateProposal(baseProposal(), rules({ userRegion: '' }), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('geo.region-allowed')));
});

test('engaged kill switch refuses everything', () => {
  const v = validateProposal(baseProposal(), rules({ approvalThresholdUsd: 10000 }), {
    engaged: true,
    reason: 'daily loss cap breached',
    engagedAt: '2026-11-29T00:00:00.000Z',
    engagedBy: 'system',
  });
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('kill-switch')));
});

test('oversized single trade is refused', () => {
  const p = baseProposal();
  p.allocations[0].usdValue = 5000; // maxTradeUsd is 1000
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('max-trade-size')));
});

test('large-but-clean proposal passes policy yet needs human approval', () => {
  const v = validateProposal(baseProposal(), rules({ approvalThresholdUsd: 100 }), KILL_OFF);
  assert.equal(v.approved, true);
  assert.equal(v.needsHumanApproval, true);
  assert.ok(v.approvalReason?.includes('exceeds human-approval threshold'));
});

test('duplicate symbol is refused', () => {
  const p = baseProposal();
  p.allocations.push({ ...p.allocations[0] });
  p.cashPct = 40; // keep the sum at 100
  const v = validateProposal(p, rules(), KILL_OFF);
  assert.equal(v.approved, false);
  assert.ok(v.violations.some((x) => x.includes('sane-allocations')));
});
