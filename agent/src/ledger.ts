// Breaker for cbStocks — paper ledger.
// Paper mode is the DEFAULT and the only mode that works today: simulated
// fills against mock NAV prices, recorded in a local JSON file. No wallet,
// no RPC call, no real money. The ledger is the paper trail the dashboard's
// traction board reads.
//
// Live execution lives in execution.ts as an explicit, guarded stub —
// it cannot run by accident.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PaperFill } from './types.js';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const LEDGER_PATH = join(DATA_DIR, 'paper-ledger.json');

export interface PaperLedger {
  /** Simulated cash balance in USD. */
  cashUsd: number;
  /** Simulated holdings: symbol -> { usdValue, avgPriceUsd }. */
  holdings: Record<string, { usdValue: number; avgPriceUsd: number }>;
  fills: PaperFill[];
}

export function readLedger(): PaperLedger {
  if (!existsSync(LEDGER_PATH)) {
    return { cashUsd: 0, holdings: {}, fills: [] };
  }
  return JSON.parse(readFileSync(LEDGER_PATH, 'utf8')) as PaperLedger;
}

export function writeLedger(ledger: PaperLedger): void {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2) + '\n', 'utf8');
}

let fillCounter = 0;

export function recordPaperFill(
  ledger: PaperLedger,
  fill: Omit<PaperFill, 'id' | 'mode' | 'filledAt'>,
): PaperFill {
  fillCounter += 1;
  const full: PaperFill = {
    ...fill,
    id: `paper-${Date.now()}-${fillCounter}`,
    mode: 'paper',
    filledAt: new Date().toISOString(),
  };
  ledger.fills.push(full);
  const held = ledger.holdings[fill.symbol] ?? { usdValue: 0, avgPriceUsd: fill.priceUsd };
  const newValue = held.usdValue + fill.usdValue;
  held.avgPriceUsd =
    newValue > 0
      ? (held.avgPriceUsd * held.usdValue + fill.priceUsd * fill.usdValue) / newValue
      : fill.priceUsd;
  held.usdValue = newValue;
  ledger.holdings[fill.symbol] = held;
  ledger.cashUsd -= fill.usdValue;
  return full;
}
