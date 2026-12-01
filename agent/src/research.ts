// Breaker for cbStocks — research agent (skeleton).
// Flow: natural-language brief -> structured preferences -> sourced proposal.
// Pattern reused from Dump2Done (~/workspace/build-hybrid-ai/repo/):
// messy input in, structured plan out — here the "plan" is a portfolio with
// a cited source behind every holding.
//
// Two parts:
//  1. `parseBrief` — deterministic, rule-based parsing of the brief for the
//     constraints the policy engine needs (caps, exclusions, cash floor).
//     No LLM needed for the common phrasings; anything it cannot parse is
//     reported back as an unmet request instead of guessed.
//  2. `LLMProvider` — the interface a real LLM plugs into for the research
//     step (summarise news/earnings, explain trade-offs). The skeleton ships
//     a `MockProvider` that returns canned, clearly-labelled mock research so
//     the whole pipeline runs end-to-end with no key and no cost. A real
//     provider (OpenRouter / Gemini) is a Dec 3–4 job and must read its key
//     from the environment, never from the repo.
//
// What the research agent NEVER does: decide. It proposes. The policy
// engine (policy.ts) is the only thing that can approve a proposal.

import { CB_STOCKS, getStock } from './config.js';
import type { Allocation, Claim, Proposal, RuleFile, Source } from './types.js';

export interface LlmProvider {
  name: string;
  /** Research one symbol: returns rationale + claims. Must not invent sources. */
  researchSymbol(symbol: string, theme: string): Promise<{
    rationale: string;
    claims: Claim[];
    sourceLabels: string[];
  }>;
}

/** Mock provider: canned research, every line labelled MOCK. No key, no cost. */
export class MockProvider implements LlmProvider {
  name = 'mock (no LLM — canned research, clearly labelled)';
  async researchSymbol(symbol: string, theme: string): Promise<{
    rationale: string;
    claims: Claim[];
    sourceLabels: string[];
  }> {
    const stock = getStock(symbol);
    return {
      rationale:
        `[MOCK] ${stock?.name ?? symbol} fits the "${theme}" theme in the mock universe. ` +
        `Replace this provider with a real LLM + live sources before any real use.`,
      claims: [
        { kind: 'fact', text: `[MOCK] ${symbol} is a verified cbStock on Base (official API, 2026-11-29).` },
        { kind: 'assumption', text: `[MOCK] Mock NAV price is used for sizing; live NAV must be re-fetched.` },
        { kind: 'opinion', text: `[MOCK] Mock opinion: ${symbol} is a reasonable ${theme} holding.` },
      ],
      sourceLabels: ['Base Tokenized Stocks API (official)', 'Mock research note'],
    };
  }
}

/** Parse the constraints a brief states in plain language.
 *  Recognises: "单只上限 X%", "留 X% 现金", "不要/排除 <行业>",
 *  "max X%", "cash X%", "exclude <sector>", "no <sector>".
 *  Anything unrecognised is returned as an unmet request — never guessed. */
export function parseBrief(brief: string, base: RuleFile): { rules: RuleFile; unmet: string[] } {
  const rules: RuleFile = { ...base, excludedSectors: [...base.excludedSectors] };
  const unmet: string[] = [];
  const text = brief;

  const capMatch = text.match(/(?:单只上限|max(?:imum)? single|cap)\s*(\d+(?:\.\d+)?)\s*%/i);
  if (capMatch) rules.maxSingleWeightPct = Number(capMatch[1]);

  const cashMatch = text.match(/(?:留|现金|cash)\s*(\d+(?:\.\d+)?)\s*%/i);
  if (cashMatch) rules.minCashPct = Number(cashMatch[1]);

  const excludeMatch = text.match(/(?:不要|排除|exclude|no)\s*([^\s,，、；;]+)/i);
  if (excludeMatch) {
    const sector = excludeMatch[1].trim();
    const known = ['Tobacco', '烟草', 'Weapons', '武器', 'Gambling', '博彩', 'Oil', '石油', 'Coal', '煤炭'];
    if (known.some((k) => k.toLowerCase() === sector.toLowerCase())) {
      const canonical: Record<string, string> = {
        '烟草': 'Tobacco', '武器': 'Weapons', '博彩': 'Gambling', '石油': 'Oil', '煤炭': 'Coal',
      };
      const name = canonical[sector] ?? sector;
      if (!rules.excludedSectors.includes(name)) rules.excludedSectors.push(name);
    } else {
      unmet.push(`could not map excluded sector "${sector}" to a known sector — ignored, not guessed`);
    }
  }

  return { rules, unmet };
}

/** Build a proposal from a brief. Deterministic sizing; research via provider. */
export async function buildProposal(
  brief: string,
  portfolioUsd: number,
  rules: RuleFile,
  provider: LlmProvider,
  now = new Date(),
): Promise<Proposal> {
  const { rules: parsed, unmet } = parseBrief(brief, rules);
  const theme = parsed.wantedThemes[0] ?? 'diversified';

  // Candidate universe: allowlisted, verified, not in an excluded sector.
  const candidates = CB_STOCKS.filter(
    (s) =>
      parsed.allowlist.includes(s.symbol) &&
      s.verified &&
      !parsed.excludedSectors.some((x) => x.toLowerCase() === s.sector.toLowerCase()),
  );

  const investPct = 100 - parsed.minCashPct;
  const perName = Math.min(parsed.maxSingleWeightPct, investPct / Math.max(candidates.length, 1));
  const weightPct = Math.floor(perName * 100) / 100;

  const allocations: Allocation[] = [];
  let usedPct = 0;
  for (const stock of candidates) {
    if (usedPct + weightPct > investPct) break;
    const research = await provider.researchSymbol(stock.symbol, theme);
    const usdValue = (weightPct / 100) * portfolioUsd;
    allocations.push({
      symbol: stock.symbol,
      weightPct,
      usdValue: Math.round(usdValue * 100) / 100,
      rationale: research.rationale,
      sources: research.sourceLabels.map((label) => ({
        label,
        url:
          label === 'Base Tokenized Stocks API (official)'
            ? 'https://api.coinbase.com/v1/tokenized-stocks'
            : 'mock://research-note',
        retrievedAt: now.toISOString(),
      })) as Source[],
      claims: research.claims,
    });
    usedPct += weightPct;
  }

  // Round the leftover into cash so weights + cash == 100 exactly.
  const cashPct = Math.round((100 - usedPct) * 100) / 100;

  const tradeOffs: string[] = [];
  if (candidates.length === 0) {
    tradeOffs.push('No candidates survived the allowlist + sector filters — proposal is 100% cash.');
  }
  if (parsed.wantedThemes.length > 0) {
    tradeOffs.push(
      `Theme "${theme}": the skeleton sizes the verified universe evenly; it does not yet rank by theme fit — that is the real research step (Dec 3–4).`,
    );
  }
  if (usedPct < investPct) {
    tradeOffs.push(
      `Only ${usedPct}% invested vs ${investPct}% target: the single-name cap (${parsed.maxSingleWeightPct}%) binds with ${candidates.length} candidates.`,
    );
  }

  return {
    id: `prop-${now.getTime()}`,
    createdAt: now.toISOString(),
    brief,
    allocations,
    cashPct,
    portfolioUsd,
    tradeOffs,
    unmetRequests: unmet,
  };
}
