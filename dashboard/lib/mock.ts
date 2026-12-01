// Breaker for cbStocks — dashboard mock data.
// EVERYTHING here is MOCK: labelled on every page that renders it.
// The Dec 5–6 job is to replace these readers with lib/api.ts calls to the
// agent service (paper ledger + audit log). Never present mock numbers as
// real traction — the competition disqualifies manipulated metrics.

export interface MockHolding {
  symbol: string;
  name: string;
  weightPct: number;
  usdValue: number;
  priceUsd: number;
  source: string;
}

export interface MockProposal {
  id: string;
  brief: string;
  createdAt: string;
  cashPct: number;
  portfolioUsd: number;
  allocations: { symbol: string; weightPct: number; usdValue: number; rationale: string }[];
  checks: { rule: string; passed: boolean; detail: string }[];
  status: 'pending' | 'approved' | 'rejected';
}

export interface MockAuditEvent {
  seq: number;
  ts: string;
  type: string;
  actor: string;
  summary: string;
}

/** From the real demo run (agent/src/run.ts), 2026-11-29 — paper money only.
 *  Prices are the stale 2026-11-29 NAV values from the official API. */
export const MOCK_PORTFOLIO_USD = 500;
export const MOCK_CASH_USD = 50;

export const MOCK_HOLDINGS: MockHolding[] = [
  { symbol: 'AAPLc', name: 'Apple Inc.', weightPct: 9, usdValue: 45, priceUsd: 358.33, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'NVDAc', name: 'NVIDIA Corporation', weightPct: 9, usdValue: 45, priceUsd: 149.61, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'METAc', name: 'Meta Platforms Inc.', weightPct: 9, usdValue: 45, priceUsd: 628.82, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'GOOGLc', name: 'Alphabet Inc.', weightPct: 9, usdValue: 45, priceUsd: 276.03, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'TSLAc', name: 'Tesla Inc.', weightPct: 9, usdValue: 45, priceUsd: 398.78, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'AMZNc', name: 'Amazon.com Inc.', weightPct: 9, usdValue: 45, priceUsd: 254.45, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'MSTRc', name: 'Strategy Inc.', weightPct: 9, usdValue: 45, priceUsd: 81.54, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'SPCXc', name: 'Space Exploration Technologies Corp.', weightPct: 9, usdValue: 45, priceUsd: 132.31, source: 'Base Tokenized Stocks API (2026-11-29)' },
  { symbol: 'SNDKc', name: 'Sandisk Corporation', weightPct: 9, usdValue: 45, priceUsd: 680.4, source: 'Base Tokenized Stocks API (2026-11-29)' },
];

export const MOCK_PENDING_PROPOSAL: MockProposal = {
  id: 'prop-demo-001',
  brief: '要机器人 exposure、不要烟草、单只上限 20%、留 10% 现金',
  createdAt: '2026-11-29',
  cashPct: 10,
  portfolioUsd: 500,
  allocations: MOCK_HOLDINGS.map((h) => ({
    symbol: h.symbol,
    weightPct: h.weightPct,
    usdValue: h.usdValue,
    rationale: '[MOCK] Fits the Robotics theme in the mock universe.',
  })),
  checks: [
    { rule: 'geo.region-allowed', passed: true, detail: 'user region CN is allowed' },
    { rule: 'safety.kill-switch-disengaged', passed: true, detail: 'kill switch disengaged' },
    { rule: 'universe.allowlisted-and-verified', passed: true, detail: 'all 9 symbols allowlisted and verified' },
    { rule: 'limits.max-single-weight', passed: true, detail: 'no holding above 20%' },
    { rule: 'limits.excluded-sectors', passed: true, detail: 'no holdings in excluded sectors (Tobacco)' },
    { rule: 'math.weights-sum-100', passed: true, detail: 'allocations 90% + cash 10% = 100%' },
    { rule: 'limits.min-cash', passed: true, detail: 'cash 10% vs minimum 10%' },
    { rule: 'limits.max-trade-size', passed: true, detail: 'no single trade above $1000' },
    { rule: 'math.sane-allocations', passed: true, detail: 'weights non-negative, no duplicates' },
    { rule: 'research.every-holding-sourced', passed: true, detail: 'every holding cites at least one source' },
    { rule: 'math.cash-non-negative', passed: true, detail: 'cash $50.00' },
  ],
  status: 'pending',
};

export const MOCK_AUDIT: MockAuditEvent[] = [
  { seq: 1, ts: '2026-11-29T05:30:00Z', type: 'brief.received', actor: 'user', summary: 'Brief received: 要机器人 exposure、不要烟草、单只上限 20%、留 10% 现金' },
  { seq: 2, ts: '2026-11-29T05:30:01Z', type: 'proposal.generated', actor: 'agent', summary: 'Proposal prop-demo-001: 9 holdings, 10% cash' },
  { seq: 3, ts: '2026-11-29T05:30:01Z', type: 'policy.checked', actor: 'policy-engine', summary: 'Verdict: APPROVED (11/11 checks passed)' },
  { seq: 4, ts: '2026-11-29T05:30:02Z', type: 'paper.fill', actor: 'agent', summary: 'Paper fill: BUY NVDAc $45.00 @ $149.61' },
  { seq: 5, ts: '2026-11-29T05:30:02Z', type: 'paper.fill', actor: 'agent', summary: 'Paper fill: BUY AAPLc $45.00 @ $358.33' },
];

/** Traction board — ALL MOCK. Real numbers come only from the agent ledger. */
export const MOCK_TRACTION = {
  paperTrades: 9,
  paperVolumeUsd: 405,
  proposalsGenerated: 1,
  proposalsRefused: 0,
  killSwitchTrips: 0,
  note: 'MOCK — demo values from the 2026-11-29 local run. Live traction counts only real, non-self-dealing usage.',
};
