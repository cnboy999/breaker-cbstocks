// Breaker for cbStocks — append-only, hash-chained audit log.
// Every run leaves a trace: what the agent saw, proposed, what the policy
// engine decided, and what executed (or was refused, and why). A judge can
// replay the log and re-derive every decision. The hash chain makes silent
// edits detectable: each event commits to the hash of the previous one.
//
// Storage: JSONL file, one event per line. No database, no server needed.

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AuditEvent } from './types.js';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
export const AUDIT_LOG_PATH = join(DATA_DIR, 'audit.jsonl');

function hashEvent(e: Omit<AuditEvent, 'hash'>): string {
  const payload = JSON.stringify({
    seq: e.seq,
    ts: e.ts,
    type: e.type,
    actor: e.actor,
    summary: e.summary,
    data: e.data,
    prevHash: e.prevHash,
  });
  return createHash('sha256').update(payload).digest('hex');
}

export function readAuditLog(): AuditEvent[] {
  if (!existsSync(AUDIT_LOG_PATH)) return [];
  const lines = readFileSync(AUDIT_LOG_PATH, 'utf8').split('\n').filter((l) => l.trim() !== '');
  return lines.map((l) => JSON.parse(l) as AuditEvent);
}

/** Verify the hash chain. Returns the first broken sequence number, or -1. */
export function verifyAuditLog(events: AuditEvent[]): number {
  let prev = 'GENESIS';
  for (const e of events) {
    if (e.prevHash !== prev) return e.seq;
    const { hash, ...rest } = e;
    if (hashEvent(rest) !== hash) return e.seq;
    prev = hash;
  }
  return -1;
}

export function appendAuditEvent(
  type: AuditEvent['type'],
  actor: AuditEvent['actor'],
  summary: string,
  data: Record<string, unknown>,
): AuditEvent {
  mkdirSync(DATA_DIR, { recursive: true });
  const existing = readAuditLog();
  const prevHash = existing.length > 0 ? existing[existing.length - 1].hash : 'GENESIS';
  const base: Omit<AuditEvent, 'hash'> = {
    seq: existing.length + 1,
    ts: new Date().toISOString(),
    type,
    actor,
    summary,
    data,
    prevHash,
  };
  const event: AuditEvent = { ...base, hash: hashEvent(base) };
  appendFileSync(AUDIT_LOG_PATH, JSON.stringify(event) + '\n', 'utf8');
  return event;
}
