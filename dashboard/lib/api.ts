// Breaker for cbStocks — dashboard API client (STUB).
// Dec 5–6 job: point these at the agent service so the dashboard reads the
// REAL paper ledger (agent/data/paper-ledger.json) and the REAL audit log
// (agent/data/audit.jsonl) instead of lib/mock.ts.
//
// Planned shape: the agent exposes a tiny read-only HTTP endpoint
// (or the dashboard reads the JSON files at build time for the static
// export). Until then every function throws, so a missing backend fails
// loudly instead of silently showing mock numbers as real.

export async function fetchLedger(): Promise<never> {
  throw new Error(
    'TODO (Dec 5–6): wire the dashboard to the agent paper ledger — ' +
      'see agent/data/paper-ledger.json. Mock data in lib/mock.ts is for layout only.',
  );
}

export async function fetchAuditLog(): Promise<never> {
  throw new Error(
    'TODO (Dec 5–6): wire the dashboard to the agent audit log — ' +
      'see agent/data/audit.jsonl. Mock data in lib/mock.ts is for layout only.',
  );
}
