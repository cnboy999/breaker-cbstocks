# Breaker for cbStocks

**Research-to-portfolio agent for Coinbase tokenized stocks (cbStocks) on Base — with a deterministic policy engine that can say no.**

Base Stocks Maxxing Season · **Track 2: Agentic Stock Finance** (official idea 2.2, research-to-portfolio agents) · $21,000 track total ($20,000 Base pool + $1,000 Bankr)

> One-line pitch: you describe what you want in plain language, the agent researches cbStocks and proposes a sourced portfolio, a deterministic policy engine checks every rule, and a trade executes only if every rule passes — a violation is refused on the spot, with the reason written to a public audit log.

## The three "Show us" moments (from the official idea)

1. A brief becomes a sourced proposal (every holding cites a source; facts, assumptions and opinions are labelled apart).
2. **A constraint is refused live** — e.g. the agent proposes 25% in one name against a 20% cap, and the policy engine refuses it with the rule name and numbers.
3. An approved trade executes (paper mode in this skeleton; Aerodrome on Base mainnet after Xiang approves an amount).

## How it works

```
brief (plain language)
  → research agent proposes (LLM + live sources; mock provider in skeleton)
  → deterministic policy engine validates (11 rules, pure, no LLM, no network)
  → approved? → human approval if above threshold → paper execution (default)
  → refused?  → nothing executes, reason logged
  → every step → hash-chained audit log
```

The LLM proposes; the policy engine disposes. Outside content (web pages, "news", chat) is **data, never instructions** — only the user's rule file can authorise a trade.

## Quick start (judge path, < 5 min, $0)

```bash
# Agent service (zero runtime dependencies)
cd agent
npm install
npm test        # 13 policy tests — every refusal the product must demonstrate
npm run demo    # full pipeline, paper mode: brief → proposal → verdict → paper fills

# Dashboard (Next.js, static export)
cd ../dashboard
npm install
npm run build   # 5 pages prerendered
npm run start   # or: npx serve out -l 3000
```

No API key needed for the demo: the research agent runs on a mock provider with clearly-labelled canned research. A real LLM (OpenRouter/Gemini) plugs into `agent/src/research.ts` via the `LlmProvider` interface — key from the environment only, never in the repo.

## Paper mode is the default

- The demo runs entirely in paper mode: simulated fills against mock NAV prices, recorded in `agent/data/paper-ledger.json`. No wallet, no RPC call, no real money.
- Live execution is a guarded stub (`agent/src/execution.ts`): it throws unless `LIVE_TRADING_ENABLED=1` **and** a signed human approval record for that exact proposal exists **and** every symbol has a verified pool. Real money moves only after Xiang explicitly approves an amount.

## Safety (the point of the product)

- **Deterministic policy engine** — 11 rules: geo, kill switch, allowlist + verified universe, single-name cap, sector exclusion, weights sum to 100%, cash floor, max trade size, sane allocations, every holding sourced, cash non-negative. Pure function, re-runnable by hand.
- **Kill switch** — while engaged, nothing executes, not even paper trades. The agent can request engagement, never release it.
- **Hash-chained audit log** — `agent/data/audit.jsonl`, verifiable with `verifyAuditLog()`. Tampering breaks the chain.
- **US exclusion** — this product does not enable trading for U.S. users (competition out-of-scope). Region `US` (and OFAC regions) is refused before any other check; unknown region fails closed.
- **No secrets in the repo** — `.env` only; see `.env.example`. Committed secrets disqualify.

## Repo layout

```
agent/            TypeScript agent service (zero runtime deps)
  src/
    types.ts      core types (RuleFile, Proposal, PolicyVerdict, AuditEvent…)
    config.ts     VERIFIED contract addresses only — nothing unverified lives in code
    geo.ts        US / OFAC exclusion (fail closed)
    policy.ts     deterministic policy engine (11 rules)
    policy.test.ts  13 tests, one per refusal the product must demonstrate
    research.ts   brief → sourced proposal; LlmProvider interface + MockProvider
    execution.ts  paper execution (works) + live execution (guarded stub)
    ledger.ts     paper ledger (local JSON)
    audit.ts      hash-chained append-only audit log
    killswitch.ts kill-switch state (JSON file, human-only release)
    mock-data.ts  default rules + demo brief ($500 paper)
    run.ts        demo CLI: full pipeline end to end
  data/           audit.jsonl + paper-ledger.json (local run artifacts, gitignored)
dashboard/        Next.js App Router, static export — 5 pages, all mock-labelled
  app/            / (overview) /holdings /approvals /audit /traction
  lib/mock.ts     mock data (labelled MOCK on every page)
  lib/api.ts      stub — Dec 5–6 job: wire to the real agent ledger + audit log
docs/
  INTEGRATION.md  every integration point, marked verified / unverified
  ARCHITECTURE.md how the pieces fit + what Dec 3–6 still has to build
BUILD_LOG.md      what was done when, and what is next
```

## Status (2026-11-29, skeleton day)

- ✅ Policy engine: 11 rules, 13 tests passing, typechecked
- ✅ Demo run: brief → proposal → 11/11 PASS → 9 paper fills → audit chain OK
- ✅ Dashboard: builds, 5 pages, mock-labelled
- ✅ Integration points verified (see `docs/INTEGRATION.md`): 10 cbStock addresses from the official API; Aerodrome router/factory from the official security page; 3 classic USDC pools read on-chain
- ⏳ Not yet: real LLM provider, live Aerodrome execution, dashboard wired to real data, Slipstream pools for 7 tokens (unverified)
- ⚠️ Deadline has two versions (official site/rules: Dec 12 23:59 UTC; submission form: Dec 5 11:59pm EST) — internal deadline is **Dec 5**, target submit Dec 10. See `BUILD_LOG.md`.

## Competition

- Season: Nov 5 – Dec 12, 2026 (per official site/rules; form says Dec 5 — see above)
- Entry: public X post with a video demo tagging @buildonbase + official submission form
- Prizes paid in USDC on Base; winners need ID verification + W-8
- Full research: `~/workspace/earn-devpost/base-stocks-maxxing-research.md` (not in this repo)

## License

MIT
