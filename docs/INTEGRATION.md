# Integration points — verification status (2026-11-29)

Every address, endpoint and contract below is marked **✅ verified** (with method + date) or **❌ unverified**. Nothing unverified is used in code — `agent/src/config.ts` contains verified addresses only. Never guess an address: a wrong contract address in a live swap loses real money.

## ✅ VERIFIED — cbStock token addresses (official API, live fetch 2026-11-29)

Source: `GET https://api.coinbase.com/v1/tokenized-stocks?page_size=500&include_zero_supply=false` — 138 live tokens returned. Fetched directly with curl; symbols matched exactly (case-sensitive: `NVDAc`, not `NVDAC`).

| Symbol | Contract address (Base) | Name | Multiplier | NAV USD (2026-11-29) | First mint |
|---|---|---|---|---|---|
| AAPLc | `0xb200000000000000000000C2e324d24d7eEcd1fb` | Apple Inc. | 1.0005003893019802 | 358.33 | 2026-08-12 |
| NVDAc | `0xb20000000000000000000078ee7ce2fE4908108C` | NVIDIA Corporation | 1.0005379395763694 | 149.61 | 2026-08-12 |
| METAc | `0xb2000000000000000000008bC8786B856E61707C` | Meta Platforms Inc. | 1.0003137922895982 | 628.82 | 2026-08-12 |
| GOOGLc | `0xb2000000000000000000002D0BA3164cc74f58B7` | Alphabet Inc. | 1.0003771186767842 | 276.03 | 2026-08-12 |
| TSLAc | `0xb2000000000000000000001e800a7f5189430cD0` | Tesla Inc. | 1 | 398.78 | 2026-09-03 |
| AMZNc | `0xb200000000000000000000d9192b6B456483C2E8` | Amazon.com Inc. | 1 | 254.45 | 2026-09-03 |
| AMDc | `0xB2000000000000000000000d8Ce462E99ee7A47B` | Advanced Micro Devices, Inc. | 1 | — (API returned no NAV) | 2026-09-28 |
| MSTRc | `0xb2000000000000000000004884b426556b92883d` | Strategy Inc. | 1 | 81.54 | 2026-09-03 |
| SPCXc | `0xb2000000000000000000007b9fcbd005511aCBd5` | Space Exploration Technologies Corp. | 1 | 132.31 | 2026-09-03 |
| SNDKc | `0xb200000000000000000000397293Cb8cda9a10c5` | Sandisk Corporation | 8 | 680.40 | 2026-09-03 |

Notes:
- NAV prices are **stale by design** (values from the fetch day). Live code must re-fetch; never trade on these numbers.
- AMDc had no NAV price in the API response — the demo run skipped it rather than guessing. (Possible cause: no Chainlink NAV feed configured yet — check `/nav-feeds`.)
- All tokens share the `0xb20000…` prefix pattern (Coinbase B20 factory). The API is the authority; do not trust lookalike tokens.
- The API lists 138 live tokens total — the universe is much bigger than these 10. The starter set is the 10 named in the research note.

## ✅ VERIFIED — Base Tokenized Stocks API (official docs + live call)

- Base URL: `https://api.coinbase.com/v1/tokenized-stocks`
- Docs: https://docs.base.org/sdks/tokenized-stocks/overview
- Read-only, **no API key required**. Returns contract addresses, symbols, names, descriptions, decimals, ISINs, multipliers, `nav_price` (Chainlink-based NAV / total-return value), `first_mint_date`.
- Endpoints (from docs): `GET /` (list tokens), `GET /chains` (protocol contract addresses), `GET /nav-feeds` (token→Chainlink NAV feed), `GET /total-supply/{contract_address}`, `GET /metadata/{ticker}`, `GET /images/{symbol}`, `GET /prospectus/{ticker}`, `GET /prospectuses`, `GET /corporate-actions/{id}`.
- Pagination: `page_size` (default 100, max 500), `page_token`; `include_zero_supply` (default true — live tokens with zero supply are included; test/not-live tokens never returned).
- Onchain registry the price feeds read: `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` (quoted from docs.base.org — re-verify on-chain before use).

## ✅ VERIFIED — Aerodrome contracts (official security page, 2026-11-29)

Source: https://aerodrome.finance/security (read directly, same day).

| Contract | Address |
|---|---|
| Router (Classic AMM) | `0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43` |
| PoolFactory (Classic) | `0x420DD381b31aEf6683db6B902084cB0FFECe40Da` |
| UniversalRouter | `0x6Cb442acF35158D5eDa88fe602221b67B400Be3E` |
| Slipstream SwapRouter (legacy factory generation) | `0xBE6D8f0d05cC4be24d5167a3eF062215bE6D18a5` |
| Slipstream Quoter (legacy) | `0x254cF9E1E6e233aa1AC962CB9B05b2cfeAaE15b0` |
| Slipstream PoolFactory (legacy) | `0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A` |
| AERO token | `0x940181a94A35A4569E4529A3CDfB74e38FD98631` |
| Voter | `0x16613524e02ad97eDfeF371bC883F2F5d6C480A5` |

## ✅ VERIFIED — Classic volatile USDC pools (read on-chain, 2026-11-29)

Method: `PoolFactory.getPool(USDC, token, false)` via public Base RPC (`https://mainnet.base.org`, viem). Zero address = no pool.

| Pair | Pool address |
|---|---|
| USDC / AAPLc (volatile) | `0x6b74fC52Dd84bEb8d2D1BE16732749Dee70C45e7` |
| USDC / NVDAc (volatile) | `0x2e39A9018330c8784956998185D23D9dB503d1F7` |
| USDC / SPCXc (volatile) | `0xe06988BF596e4F1f6aD8571D15148095597C86C1` |

No stable pools exist for any of the 10 tokens (all `getPool(..., true)` returned zero). These three are the only tokens with a verified live route today.

## ⚠️ MULTI-SOURCE (not directly from the issuer) — USDC on Base

- `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- Confirmed by multiple independent sources (Aerodrome skill docs, solvinc.io scanner quoting aerodrome.finance/security + BaseScan). Re-verify on BaseScan before any mainnet use.

## ❌ UNVERIFIED — Slipstream pools for the other 7 tokens

- METAc, GOOGLc, TSLAc, AMZNc, AMDc, MSTRc, SNDKc: **no classic pool** (factory returns zero) and **no pool on the legacy Slipstream factory** (tested `getPool` with tick spacings 1, 50, 100, 200, 500, 2000, 3000 — all zero).
- Most likely they trade on the newer **Gauges V3 factory** (secondary source: sail-money/sailor commit — SwapRouter `0x698Cb2b6dd822994581fEa6eA4Fc755d1363A92F`, MixedQuoterV3 `0xCd2A7D98e82D6107eac1828ce8DeAA6acB65b555`, factory `0xf8f2eB…`). **NOT on the official Aerodrome security page — do not use until verified against an official source or read on-chain.**
- Until verified, live execution must refuse these 7 symbols (the code does — see `execution.ts` / `unroutableSymbols`).

## ❌ UNVERIFIED — everything else

- CoinGecko price cross-check for cbStocks (endpoint + rate limits): not yet checked (Dec 3).
- x402 (not needed for idea A).
- Aave V4 Equities Hub addresses (idea 2.3 — out of scope for this build).
- The OFAC list in `agent/src/geo.ts` is a placeholder — replace with the live OFAC list before any public launch.
- Per-track winner counts / per-prize splits, judging criteria/weights, winners announcement date, multi-track entry rule — official site does not publish them (see research note).
