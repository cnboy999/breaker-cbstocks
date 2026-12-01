// Breaker for cbStocks — verified on-chain configuration.
// RULE: only addresses verified against an official source go here.
// Anything unverified lives in docs/INTEGRATION.md as UNVERIFIED, never in code.
//
// Verification log (2026-11-29, all live checks):
// - cbStock addresses: fetched directly from the official Coinbase API
//   GET https://api.coinbase.com/v1/tokenized-stocks (138 live tokens that day).
// - Aerodrome addresses: copied from the official security page
//   https://aerodrome.finance/security (same day).
// - Classic volatile USDC pools for AAPLc / NVDAc / SPCXc: read on-chain from
//   the PoolFactory contract itself via getPool(USDC, token, false).
// - USDC on Base: 0x833589... — confirmed by multiple independent sources
//   (Aerodrome skill docs, solvinc.io scanner); re-verify on BaseScan before
//   any mainnet use.
// - The other 7 tokens have NO classic pool and NO pool on the legacy
//   Slipstream factory (checked tick spacings 1/50/100/200/500/2000/3000).
//   Their pools (if any) live on a newer factory — UNVERIFIED, not listed here.

import type { Address, CbStock } from './types.js';

export const CHAIN_ID = 8453; // Base mainnet
export const CHAIN_NAME = 'Base';

/** Official Base Tokenized Stocks API (read-only, no key required). */
export const TOKENIZED_STOCKS_API = 'https://api.coinbase.com/v1/tokenized-stocks';

/** USDC on Base (Circle). Multi-source confirmed; re-verify on BaseScan pre-mainnet. */
export const USDC_ADDRESS: Address = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

/** Aerodrome — official security page, 2026-11-29. */
export const AERODROME = {
  /** Classic AMM router (stable + volatile pools). */
  router: '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43' as Address,
  /** Classic pool factory. */
  poolFactory: '0x420DD381b31aEf6683db6B902084cB0FFECe40Da' as Address,
  /** Universal router (multi-protocol). */
  universalRouter: '0x6Cb442acF35158D5eDa88fe602221b67B400Be3E' as Address,
  /** Slipstream (CLMM) swap router — legacy factory generation. */
  slipstreamSwapRouter: '0xBE6D8f0d05cC4be24d5167a3eF062215bE6D18a5' as Address,
  /** Slipstream legacy quoter. */
  slipstreamQuoter: '0x254cF9E1E6e233aa1AC962CB9B05b2cfeAaE15b0' as Address,
  /** Slipstream legacy CL pool factory. */
  slipstreamPoolFactory: '0x5e7BB104d84c7CB9B682AaC2F3d509f5F406809A' as Address,
} as const;

/**
 * Classic volatile USDC pools verified on-chain (factory getPool, 2026-11-29).
 * Tokens NOT listed here have no verified pool yet — the execution layer must
 * refuse to route them live and say so, instead of guessing an address.
 */
export const VERIFIED_CLASSIC_POOLS: Readonly<Record<string, Address>> = {
  AAPLc: '0x6b74fC52Dd84bEb8d2D1BE16732749Dee70C45e7',
  NVDAc: '0x2e39A9018330c8784956998185D23D9dB503d1F7',
  SPCXc: '0xe06988BF596e4F1f6aD8571D15148095597C86C1',
};

/**
 * The 10-token starter universe. All addresses verified against the official
 * Coinbase Tokenized Stocks API on 2026-11-29 (live fetch, 138 tokens).
 * NAV prices below are the values returned that day — STALE by design.
 * Live code must re-fetch them from the API; never trade on these numbers.
 */
export const CB_STOCKS: CbStock[] = [
  { symbol: 'AAPLc', name: 'Apple Inc.', contractAddress: '0xb200000000000000000000C2e324d24d7eEcd1fb', sector: 'Technology', decimals: 8, multiplier: 1.0005003893019802, navPriceUsd: 358.32871417, verified: true },
  { symbol: 'NVDAc', name: 'NVIDIA Corporation', contractAddress: '0xb20000000000000000000078ee7ce2fE4908108C', sector: 'Technology', decimals: 8, multiplier: 1.0005379395763694, navPriceUsd: 149.61143864, verified: true },
  { symbol: 'METAc', name: 'Meta Platforms Inc.', contractAddress: '0xb2000000000000000000008bC8786B856E61707C', sector: 'Technology', decimals: 8, multiplier: 1.0003137922895982, navPriceUsd: 628.8172561, verified: true },
  { symbol: 'GOOGLc', name: 'Alphabet Inc.', contractAddress: '0xb2000000000000000000002D0BA3164cc74f58B7', sector: 'Technology', decimals: 8, multiplier: 1.0003771186767842, navPriceUsd: 276.02905646, verified: true },
  { symbol: 'TSLAc', name: 'Tesla Inc.', contractAddress: '0xb2000000000000000000001e800a7f5189430cD0', sector: 'Automotive', decimals: 8, multiplier: 1, navPriceUsd: 398.777, verified: true },
  { symbol: 'AMZNc', name: 'Amazon.com Inc.', contractAddress: '0xb200000000000000000000d9192b6B456483C2E8', sector: 'Consumer', decimals: 8, multiplier: 1, navPriceUsd: 254.454, verified: true },
  { symbol: 'AMDc', name: 'Advanced Micro Devices, Inc.', contractAddress: '0xB2000000000000000000000d8Ce462E99ee7A47B', sector: 'Technology', decimals: 8, multiplier: 1, navPriceUsd: null, verified: true },
  { symbol: 'MSTRc', name: 'Strategy Inc.', contractAddress: '0xb2000000000000000000004884b426556b92883d', sector: 'Technology', decimals: 8, multiplier: 1, navPriceUsd: 81.54, verified: true },
  { symbol: 'SPCXc', name: 'Space Exploration Technologies Corp.', contractAddress: '0xb2000000000000000000007b9fcbd005511aCBd5', sector: 'Aerospace', decimals: 8, multiplier: 1, navPriceUsd: 132.307, verified: true },
  { symbol: 'SNDKc', name: 'Sandisk Corporation', contractAddress: '0xb200000000000000000000397293Cb8cda9a10c5', sector: 'Technology', decimals: 8, multiplier: 8, navPriceUsd: 680.4, verified: true },
];

export function getStock(symbol: string): CbStock | undefined {
  return CB_STOCKS.find((s) => s.symbol === symbol);
}

/** Symbols the agent may trade, from the verified universe only. */
export const TRADABLE_SYMBOLS: string[] = CB_STOCKS.map((s) => s.symbol);
