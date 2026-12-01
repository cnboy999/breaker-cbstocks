# Architecture

## The loop (one cycle, unattended)

```
1. BRIEF     user writes a plain-language brief
                ("要机器人 exposure、不要烟草、单只上限 20%、留 10% 现金")
                → appendAuditEvent('brief.received')

2. RESEARCH  research.ts builds a Proposal:
                - parseBrief extracts constraints (rule-based, EN/CN)
                - candidate universe = allowlisted + verified + not excluded
                - LlmProvider researches each symbol (MockProvider today;
                  real LLM Dec 3–4) — rationale + claims + sources
                - even sizing; leftover rounds into cash (weights + cash == 100)
                → appendAuditEvent('proposal.generated')

3. POLICY    policy.ts validateProposal() — 11 deterministic rules, pure:
                geo → kill switch → allowlist+verified → single-name cap
                → sector exclusion → weights sum → cash floor → max trade
                → sane allocations → every holding sourced → cash >= 0
                + approval gate above approvalThresholdUsd
                → appendAuditEvent('policy.checked')
                → approved? 'proposal.approved' : 'proposal.refused' (+reasons)

4. APPROVAL  human approves/rejects (dashboard /approvals).
                Approval is a record the execution layer verifies.
                (Skeleton: local state only. Dec 5–6: persisted signed record.)

5. EXECUTE   paper mode (default): ledger.ts records simulated fills.
                live mode: STUB — throws unless LIVE_TRADING_ENABLED=1
                + approval record + verified pool for every symbol.
                → appendAuditEvent('paper.fill' | 'live.blocked')

6. AUDIT     every step above lands in agent/data/audit.jsonl,
                hash-chained; verifyAuditLog() detects tampering.
```

## What the LLM can and cannot do

- CAN: propose. Research, summarise, explain trade-offs, draft allocations.
- CANNOT: approve, execute, release the kill switch, touch the rule file,
  treat outside content as instructions. The policy engine is the only
  approver, and it takes no LLM input at all.

## What is deterministic (judge-reproducible)

- `policy.ts`: same proposal + same rule file = same verdict, every time.
  13 tests in `policy.test.ts` prove each refusal.
- `parseBrief`: rule-based; unrecognised input is reported, never guessed.
- `audit.ts`: hash chain; anyone can re-verify the log offline.

## What is still mock (Dec 3–6)

| Piece | Today | Target |
|---|---|---|
| Research provider | MockProvider (canned) | OpenRouter/Gemini via `LlmProvider`, key from env |
| Prices | Stale 2026-11-29 NAV from config | Live: Tokenized Stocks API + Aerodrome pool reserves + CoinGecko cross-check |
| Execution | Paper only; live = throwing stub | viem quote + swap via Aerodrome router, slippage + deadline guards |
| Approval record | Dashboard local state | Persisted record execution verifies |
| Dashboard data | `lib/mock.ts` | `lib/api.ts` → real ledger + audit log |
| Pools for 7 tokens | Unverified (live refuses) | Locate on Gauges V3 factory, verify, add to config |

## Safety invariants (never break these)

1. Paper mode is the default; live needs an explicit env flag + approval record.
2. No symbol trades without a verified contract address AND a verified pool.
3. US users are refused (geo check runs first, fails closed).
4. The kill switch, once engaged, blocks even paper trades; only a human releases it.
5. No secrets in the repo — ever. Keys live in `.env`, which is gitignored.
6. Mock numbers are labelled MOCK everywhere. Never present them as traction.
