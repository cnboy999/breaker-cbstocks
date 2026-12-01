// Breaker for cbStocks — mock data + defaults.
// EVERYTHING in this file is clearly-labelled demo data. Mock NAV prices are
// the stale values fetched from the official API on 2026-11-29; they exist so
// the pipeline runs end-to-end with no network. Never trade on them.

import type { RuleFile } from './types.js';
import { TRADABLE_SYMBOLS } from './config.js';

/** Default rule file for demos. Mirrors the example brief in the research note. */
export const DEFAULT_RULES: RuleFile = {
  version: 1,
  userRegion: 'CN', // self-declared for the demo; verify properly before live use
  maxSingleWeightPct: 20,
  minCashPct: 10,
  excludedSectors: ['Tobacco'],
  wantedThemes: ['Robotics', 'AI'],
  allowlist: TRADABLE_SYMBOLS,
  maxTradeUsd: 1000,
  approvalThresholdUsd: 500,
  dailyLossCapPct: 5,
};

/** The demo brief — the same example the research note uses. */
export const DEMO_BRIEF =
  '要机器人 exposure、不要烟草、单只上限 20%、留 10% 现金';

/** Demo portfolio size in USD (paper money only). $500 keeps the $450 of trades
 *  under the $500 human-approval threshold, so the demo runs the full loop. */
export const DEMO_PORTFOLIO_USD = 500;
