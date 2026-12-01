# Breaker for cbStocks — BUILD_LOG

## 2026-11-29 (Sun) — skeleton day (Day 0)

Xiang approved idea A ("Breaker for cbStocks", Track 2) at ~13:24 CST. This skeleton was built the same afternoon, local only. No registration, no account, no money, no post, no deploy, no real trade.

### Done today

**Agent service (`agent/`, plain TypeScript, zero runtime deps)**
- `types.ts` — core types: RuleFile, Proposal, Allocation (with sources + fact/assumption/opinion claims), PolicyVerdict, PaperFill, hash-chained AuditEvent, KillSwitchState.
- `config.ts` — ONLY verified addresses: 10 cbStocks (official API), Aerodrome router/factory/universal router/Slipstream router+quoter (official security page), 3 classic USDC pools (read on-chain). Unverified things are NOT in code.
- `policy.ts` — deterministic policy engine, 11 rules (geo → kill switch → allowlist+verified universe → single-name cap → sector exclusion → weights sum 100% → cash floor → max trade size → sane allocations → every holding sourced → cash non-negative) + human-approval gate above a USD threshold.
- `policy.test.ts` — **13 tests, all passing** (`npm test`): clean pass, cap breach, excluded sector, cash floor, weights sum, unverified symbol, unsourced holding, US region, unknown region (fail closed), kill switch, oversized trade, approval gate, duplicate symbol.
- `research.ts` — brief → sourced proposal; rule-based brief parser (caps, cash, exclusions in EN/CN); `LlmProvider` interface + `MockProvider` (canned, labelled MOCK). Even sizing across the verified universe; leftover rounds into cash so weights + cash == 100 exactly.
- `execution.ts` — paper execution works (local JSON ledger); live execution is a guarded stub that throws unless `LIVE_TRADING_ENABLED=1` + approval record + verified pool. Helpers `routableSymbols` / `unroutableSymbols`.
- `ledger.ts` — paper ledger (cash, holdings, fills).
- `audit.ts` — append-only hash-chained JSONL log + `verifyAuditLog()`.
- `killswitch.ts` — JSON-file state; agent can request engagement, never release; corrupt state fails closed (treated as engaged).
- `geo.ts` — US + OFAC-placeholder blocked; unknown region fails closed.
- `mock-data.ts` — default rules (cap 20%, cash 10%, exclude Tobacco, region CN) + demo brief + $500 paper portfolio (sized so the $450 of trades stays under the $500 approval threshold and the demo runs the full loop).
- `run.ts` — demo CLI. **Verified end-to-end run 2026-11-29**: brief → 10-holding proposal (9% each, 10% cash) → 11/11 policy PASS → 9 paper fills → audit log 13 events, hash chain OK. AMDc skipped: the official API returned no NAV price, so the agent refused to guess one.

**Dashboard (`dashboard/`, Next.js App Router, static export)**
- 5 pages, all mock-labelled: `/` overview, `/holdings`, `/approvals` (client component, approve/reject local state), `/audit`, `/traction`.
- `lib/mock.ts` — mock data from the real demo run; `lib/api.ts` — stub for the Dec 5–6 wiring job.
- **Verified: `npm run build` succeeds, all 5 routes prerendered as static content.**

**Verification (live checks, 2026-11-29 — see `docs/INTEGRATION.md`)**
- Official Coinbase API `GET https://api.coinbase.com/v1/tokenized-stocks` fetched live: 138 live tokens; 10 starter addresses extracted.
- Aerodrome official security page read: router/factory/universal router/Slipstream addresses.
- On-chain reads via public Base RPC (`mainnet.base.org`, viem): classic volatile USDC pools exist for AAPLc, NVDAc, SPCXc only; the other 7 have NO classic pool and NO pool on the legacy Slipstream factory (tested 7 tick spacings).

### Not done / open

- Real LLM provider (OpenRouter/Gemini) — interface ready, mock only for now.
- Live Aerodrome execution — stub only; needs quote + swap via viem + slippage/deadline guards + approval-record check.
- Dashboard wired to real agent data — currently mock-labelled.
- Slipstream pools for METAc/GOOGLc/TSLAc/AMZNc/AMDc/MSTRc/SNDKc — unverified (likely on the newer Gauges V3 factory; secondary source only, NOT on the official security page — do not use until verified).
- CoinGecko price cross-check — not yet verified.
- Official deadline re-check (Dec 5 vs Dec 12) — Dec 2 first job.
- GitHub repo creation + upload — via browser (VM cannot push); repo must be public with README + About (website = bounty URL, topic `makefun` is NOT relevant here — this is a Base competition, not make.fun; use the Base quest URL when the repo is created).

### Next (per plan, Dec 2–5 — internal deadline Dec 5)

1. **Dec 2 (核对日)**: re-check official deadline (Dec 5 vs Dec 12) on site + rules + form; confirm form fields (page 2 needs Google login); create public GitHub repo, upload skeleton; port Breaker strategy engine details from Agentware design; Day-1 build-in-public X post.
2. **Dec 3**: Aerodrome buy path (USDC→cbStock) on testnet first; price source (pool reserves + CoinGecko cross-check); research agent v1 with real LLM provider.
3. **Dec 4 (Payday submit day — light)**: policy engine unit tests + dashboard skeleton only.
4. **Dec 5 (内部死线)**: approval flow + execution path in paper mode end-to-end; testnet full run; **minimum viable submission ready tonight** (repo + demo video draft + form draft).

### Facts NOT yet verified (do not state as true)

- Per-track winner counts and per-prize splits (official site does not show them).
- Judging criteria/weights (official site lists none; 50/25/25 is secondary reporting only).
- Winners announcement date (not published).
- Whether one project may enter multiple tracks (rules say "only if the Quest Page allows it" — page does not say).
- Slipstream/Gauges V3 pool addresses for the 7 tokens without classic pools.
- CoinGecko API coverage/rate limits for cbStock prices.
- Whether the OFAC placeholder list in `geo.ts` matches the live OFAC list (it does NOT yet — replace before any public launch).
