// Breaker for cbStocks — kill switch.
// One flag, checked by the policy engine before anything executes.
// While engaged, NOTHING executes — not even paper trades. The switch is
// deliberately boring: a JSON file, no network, no LLM, no way for the agent
// to talk itself out of it. A human engages/releases it; the agent can only
// request engagement (e.g. when the daily loss cap is breached) — it can
// never release it on its own.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { KillSwitchState } from './types.js';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const STATE_PATH = join(DATA_DIR, 'killswitch.json');

const DISENGAGED: KillSwitchState = {
  engaged: false,
  reason: null,
  engagedAt: null,
  engagedBy: null,
};

export function readKillSwitch(): KillSwitchState {
  if (!existsSync(STATE_PATH)) return { ...DISENGAGED };
  try {
    return JSON.parse(readFileSync(STATE_PATH, 'utf8')) as KillSwitchState;
  } catch {
    // Corrupt state file = fail closed: treat as engaged.
    return {
      engaged: true,
      reason: 'kill-switch state file unreadable — failing closed',
      engagedAt: new Date().toISOString(),
      engagedBy: 'system',
    };
  }
}

function writeState(state: KillSwitchState): void {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

/** Human-only. The agent must never call this to release itself. */
export function engageKillSwitch(reason: string, by: string): KillSwitchState {
  const state: KillSwitchState = {
    engaged: true,
    reason,
    engagedAt: new Date().toISOString(),
    engagedBy: by,
  };
  writeState(state);
  return state;
}

/** Human-only. */
export function releaseKillSwitch(by: string): KillSwitchState {
  const state: KillSwitchState = {
    engaged: false,
    reason: null,
    engagedAt: null,
    engagedBy: by,
  };
  writeState(state);
  return state;
}
