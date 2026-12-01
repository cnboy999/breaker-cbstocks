// Breaker for cbStocks — execution layer.
// Two modes, and the difference between them is the whole point:
//
// PAPER (default, works today): simulated fills against mock NAV prices,
// recorded in the local paper ledger. No wallet, no RPC, no real money.
// Every demo, every judge run, every traction-board number uses paper mode
// unless a human explicitly switches it on.
//
// LIVE (stub — NOT implemented): a real Aerodrome swap on Base mainnet.
// It is deliberately impossible to trigger by accident:
//   - the function throws unless LIVE_TRADING_ENABLED=1 in the environment,
//   - it requires a signed human approval record for the exact proposal,
//   - it requires a non-empty, explicitly configured operator wallet,
//   - and it refuses any token without a VERIFIED pool address.
// Real money moves only after Xiang explicitly approves an amount — that is
// a product rule, not a code comment. Dec 3 job: implement quote + swap via
// viem against AERODROME.router, with slippage + deadline guards.

import { getStock, VERIFIED_CLASSIC_POOLS } from './config.js';
import { readLedger, recordPaperFill, writeLedger } from './ledger.js';
import type { PaperFill, Proposal } from './types.js';

export interface ExecutionResult {
  mode: 'paper' | 'live';
  fills: PaperFill[];
  refused: string[];
}

/** Execute an APPROVED proposal in paper mode. */
export function executePaper(proposal: Proposal): ExecutionResult {
  const ledger = readLedger();
  // Seed the paper ledger with the proposal's (simulated) portfolio cash
  // the first time it is used. Paper money only — this is not a deposit.
  if (ledger.fills.length === 0 && ledger.cashUsd === 0) {
    ledger.cashUsd = proposal.portfolioUsd;
  }
  const fills: PaperFill[] = [];
  const refused: string[] = [];

  for (const alloc of proposal.allocations) {
    const stock = getStock(alloc.symbol);
    const price = stock?.navPriceUsd ?? null;
    if (price === null || price <= 0) {
      refused.push(`${alloc.symbol}: no usable price — skipped, not guessed`);
      continue;
    }
    fills.push(
      recordPaperFill(ledger, {
        proposalId: proposal.id,
        symbol: alloc.symbol,
        side: 'BUY',
        usdValue: alloc.usdValue,
        priceUsd: price,
      }),
    );
  }
  writeLedger(ledger);
  return { mode: 'paper', fills, refused };
}

/**
 * Live execution — STUB. Throws always, until the Dec 3 implementation lands
 * AND the three guards below are satisfied. Do not "quickly wire this up".
 */
export function executeLive(_proposal: Proposal): ExecutionResult {
  if (process.env.LIVE_TRADING_ENABLED !== '1') {
    throw new Error(
      'LIVE_TRADING_ENABLED is not "1" — live execution is disabled. ' +
        'Paper mode is the default. Real money moves only after Xiang explicitly approves an amount.',
    );
  }
  // Guards the Dec 3 implementation must enforce (kept here so they cannot
  // be forgotten when the stub is replaced):
  //   1. A signed human approval record for THIS proposal id must exist.
  //   2. An operator wallet must be explicitly configured (never a hardcoded key).
  //   3. Every symbol must have a VERIFIED pool in VERIFIED_CLASSIC_POOLS
  //      (or a verified Slipstream pool) — no pool, no trade.
  //   4. Quote via the Aerodrome router with a slippage cap + deadline.
  throw new Error(
    'TODO (Dec 3): live execution not implemented yet — quote + swap via viem ' +
      'against AERODROME.router, with slippage/deadline guards and the approval-record check.',
  );
}

/** Symbols in this proposal that have a verified pool (routable live one day). */
export function routableSymbols(proposal: Proposal): string[] {
  return proposal.allocations
    .map((a) => a.symbol)
    .filter((s) => s in VERIFIED_CLASSIC_POOLS);
}

/** Symbols with no verified pool — live execution must refuse these. */
export function unroutableSymbols(proposal: Proposal): string[] {
  return proposal.allocations
    .map((a) => a.symbol)
    .filter((s) => !(s in VERIFIED_CLASSIC_POOLS));
}
