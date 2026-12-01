// Breaker for cbStocks — demo run (CLI).
// Full pipeline, end to end, paper mode only:
//   brief -> research proposal -> policy check -> (approved? paper execute)
//   -> audit trail written -> verdict printed.
// Run: `npm run demo` (from agent/) — no key, no network, no real money.
//
// This is the run the demo video will show, and the run a judge can repeat
// in under a minute.

import { appendAuditEvent, readAuditLog, verifyAuditLog } from './audit.js';
import { executePaper, routableSymbols, unroutableSymbols } from './execution.js';
import { readKillSwitch } from './killswitch.js';
import { MockProvider, buildProposal } from './research.js';
import { validateProposal } from './policy.js';
import { DEFAULT_RULES, DEMO_BRIEF, DEMO_PORTFOLIO_USD } from './mock-data.js';

async function main(): Promise<void> {
  const brief = process.argv[2] ?? DEMO_BRIEF;
  const portfolioUsd = Number(process.argv[3] ?? DEMO_PORTFOLIO_USD);

  console.log('=== Breaker for cbStocks — demo run (PAPER MODE, no real money) ===\n');
  console.log(`Brief: ${brief}`);
  console.log(`Portfolio: $${portfolioUsd} (paper)\n`);

  appendAuditEvent('brief.received', 'user', `Brief received: ${brief}`, { brief, portfolioUsd });

  // 1. Research proposes.
  const proposal = await buildProposal(brief, portfolioUsd, DEFAULT_RULES, new MockProvider());
  appendAuditEvent('proposal.generated', 'agent', `Proposal ${proposal.id}: ${proposal.allocations.length} holdings, ${proposal.cashPct}% cash`, {
    proposalId: proposal.id,
    allocations: proposal.allocations.map((a) => `${a.symbol} ${a.weightPct}%`),
    cashPct: proposal.cashPct,
    unmetRequests: proposal.unmetRequests,
  });
  console.log('--- Proposal ---');
  for (const a of proposal.allocations) {
    console.log(`  ${a.symbol.padEnd(8)} ${String(a.weightPct).padStart(5)}%  $${a.usdValue.toFixed(2)}  — ${a.rationale}`);
  }
  console.log(`  CASH     ${String(proposal.cashPct).padStart(5)}%  $${((proposal.cashPct / 100) * portfolioUsd).toFixed(2)}`);
  if (proposal.tradeOffs.length > 0) {
    console.log('\nTrade-offs the agent disclosed:');
    for (const t of proposal.tradeOffs) console.log(`  - ${t}`);
  }
  if (proposal.unmetRequests.length > 0) {
    console.log('\nUnmet requests (said out loud, not guessed):');
    for (const u of proposal.unmetRequests) console.log(`  - ${u}`);
  }

  // 2. Policy engine disposes.
  const verdict = validateProposal(proposal, DEFAULT_RULES, readKillSwitch());
  appendAuditEvent('policy.checked', 'policy-engine', `Verdict: ${verdict.approved ? 'APPROVED' : 'REFUSED'} (${verdict.checks.filter((c) => c.passed).length}/${verdict.checks.length} checks passed)`, {
    proposalId: proposal.id,
    approved: verdict.approved,
    violations: verdict.violations,
    needsHumanApproval: verdict.needsHumanApproval,
  });
  console.log('\n--- Policy verdict ---');
  for (const c of verdict.checks) {
    console.log(`  ${c.passed ? 'PASS' : 'FAIL'}  [${c.rule}] ${c.detail}`);
  }

  if (!verdict.approved) {
    appendAuditEvent('proposal.refused', 'policy-engine', `Proposal ${proposal.id} refused`, {
      proposalId: proposal.id,
      violations: verdict.violations,
    });
    console.log('\nREFUSED — nothing executes. Violations:');
    for (const v of verdict.violations) console.log(`  - ${v}`);
    console.log('\n(This is the "Show us" moment: the agent refusing to break a constraint.)');
  } else if (verdict.needsHumanApproval) {
    appendAuditEvent('proposal.approved', 'policy-engine', `Proposal ${proposal.id} passed all rules but needs human approval`, {
      proposalId: proposal.id,
      approvalReason: verdict.approvalReason,
    });
    console.log(`\nAPPROVED by policy, but HUMAN APPROVAL REQUIRED: ${verdict.approvalReason}`);
    console.log('Demo stops here — no execution without a human approval record.');
  } else {
    appendAuditEvent('proposal.approved', 'policy-engine', `Proposal ${proposal.id} approved`, {
      proposalId: proposal.id,
    });
    // 3. Paper execution.
    const result = executePaper(proposal);
    for (const f of result.fills) {
      appendAuditEvent('paper.fill', 'agent', `Paper fill: BUY ${f.symbol} $${f.usdValue} @ $${f.priceUsd}`, {
        fillId: f.id,
        symbol: f.symbol,
        usdValue: f.usdValue,
        priceUsd: f.priceUsd,
      });
    }
    console.log('\n--- Paper fills ---');
    for (const f of result.fills) {
      console.log(`  BUY ${f.symbol.padEnd(8)} $${f.usdValue.toFixed(2)} @ $${f.priceUsd} (paper)`);
    }
    for (const r of result.refused) console.log(`  SKIPPED: ${r}`);
    const routable = routableSymbols(proposal);
    const unroutable = unroutableSymbols(proposal);
    console.log(`\nLive-routable one day (verified classic pool): ${routable.join(', ') || 'none'}`);
    console.log(`No verified pool yet (live would refuse): ${unroutable.join(', ') || 'none'}`);
  }

  // 4. Audit integrity.
  const events = readAuditLog();
  const brokenAt = verifyAuditLog(events);
  console.log(`\nAudit log: ${events.length} events, hash chain ${brokenAt === -1 ? 'OK' : `BROKEN at seq ${brokenAt}`}`);
  console.log('Done. See agent/data/audit.jsonl and agent/data/paper-ledger.json.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
