// Breaker for cbStocks — core types
// Track 2 Agentic Stock Finance, Base Stocks Maxxing Season.
// Design ported from the Agentware "Breaker" concept (see
// ~/workspace/earn-devpost/agentware-research.md):
//   LLM proposes -> deterministic policy engine validates -> execute or refuse
//   with reasons -> every step written to an append-only audit trail.
// The LLM never decides alone; the policy engine is the only thing that can
// authorise an execution. Outside content (web pages, "news", user chat) is
// DATA, never instructions — only the user's rule file can authorise a trade.

export type Address = `0x${string}`;

/** A Coinbase tokenized stock (cbStock) on Base. */
export interface CbStock {
  symbol: string; // e.g. "NVDAc"
  name: string; // e.g. "NVIDIA Corporation"
  contractAddress: Address;
  sector: string; // e.g. "Technology" — used by the exclusion rules
  decimals: number;
  /** Share-to-token multiplier from the official API (1 = 1 share per token). */
  multiplier: number;
  /** Latest Chainlink NAV/reference price in USD, if the API returned one. */
  navPriceUsd: number | null;
  /** True only when the address was verified against the official API. */
  verified: boolean;
}

/**
 * The user's rule file. THIS is the only source of trading authority.
 * Everything the LLM proposes is checked against these rules, and a single
 * violation refuses the whole proposal.
 */
export interface RuleFile {
  version: 1;
  /** Self-declared user region (ISO country code, e.g. "CN").
   *  US users are refused outright (see geo.ts). */
  userRegion: string;
  /** Max weight of any single holding, in percent (e.g. 20). */
  maxSingleWeightPct: number;
  /** Minimum cash reserve, in percent (e.g. 10). */
  minCashPct: number;
  /** Sectors the user never wants (e.g. ["Tobacco", "Weapons"]). */
  excludedSectors: string[];
  /** Themes the user wants exposure to (e.g. ["Robotics", "AI"]). */
  wantedThemes: string[];
  /** Symbols the agent is allowed to touch. Must be a subset of the verified universe. */
  allowlist: string[];
  /** Max size of one trade in USD. Trades above this need human approval. */
  maxTradeUsd: number;
  /** Above this USD size, a human must approve even if every rule passes. */
  approvalThresholdUsd: number;
  /** Daily loss cap in percent of portfolio value; breaching it trips the kill switch. */
  dailyLossCapPct: number;
}

/** One line of a proposed portfolio. */
export interface Allocation {
  symbol: string;
  /** Target weight in percent of total portfolio value. */
  weightPct: number;
  /** USD value of this line at the proposed prices. */
  usdValue: number;
  /** Why this holding is in the proposal. */
  rationale: string;
  /** Every holding must cite at least one source (official idea 2.2: sourced research). */
  sources: Source[];
  /** "fact" | "assumption" | "opinion" — the proposal must tell them apart. */
  claims: Claim[];
}

export interface Source {
  label: string; // e.g. "Base Tokenized Stocks API — NVDAc NAV"
  url: string;
  retrievedAt: string; // ISO timestamp
}

export interface Claim {
  kind: 'fact' | 'assumption' | 'opinion';
  text: string;
}

/** What the research agent produced from a natural-language brief. */
export interface Proposal {
  id: string;
  createdAt: string;
  brief: string;
  allocations: Allocation[];
  /** Cash left over, in percent. Must be >= ruleFile.minCashPct. */
  cashPct: number;
  /** Total portfolio value the proposal is sized against, in USD. */
  portfolioUsd: number;
  /** Trade-offs the agent wants the user to see (e.g. "no robotics pure-play exists"). */
  tradeOffs: string[];
  /** True when the agent could not satisfy a request and said so. */
  unmetRequests: string[];
}

/** One rule-check outcome. */
export interface CheckResult {
  rule: string;
  passed: boolean;
  detail: string;
}

export interface PolicyVerdict {
  approved: boolean;
  checks: CheckResult[];
  /** Human-readable reasons for refusal (empty when approved). */
  violations: string[];
  /** True when a human must approve even though every rule passed. */
  needsHumanApproval: boolean;
  approvalReason: string | null;
}

/** A paper (simulated) fill. No chain interaction, no real money. */
export interface PaperFill {
  id: string;
  proposalId: string;
  symbol: string;
  side: 'BUY';
  usdValue: number;
  /** Simulated execution price in USD. */
  priceUsd: number;
  mode: 'paper';
  filledAt: string;
}

/** One append-only audit event. Hash-chained (see audit.ts). */
export interface AuditEvent {
  seq: number;
  ts: string;
  type:
    | 'brief.received'
    | 'proposal.generated'
    | 'policy.checked'
    | 'proposal.refused'
    | 'proposal.approved'
    | 'approval.granted'
    | 'approval.denied'
    | 'paper.fill'
    | 'live.blocked'
    | 'killswitch.engaged'
    | 'killswitch.released'
    | 'geo.refused';
  actor: 'user' | 'agent' | 'policy-engine' | 'system';
  summary: string;
  data: Record<string, unknown>;
  prevHash: string;
  hash: string;
}

/** Kill-switch state. While engaged, NOTHING executes — not even paper trades. */
export interface KillSwitchState {
  engaged: boolean;
  reason: string | null;
  engagedAt: string | null;
  engagedBy: string | null;
}
