'use client';

import { useState } from 'react';
import { MOCK_PENDING_PROPOSAL } from '../../lib/mock';

/** Approval flow: a human approves or rejects a policy-approved proposal.
 *  Local state only in this skeleton — the Dec 5–6 job is to persist the
 *  decision as a signed approval record the execution layer can check. */
export default function ApprovalsPage() {
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>(
    MOCK_PENDING_PROPOSAL.status,
  );
  const p = MOCK_PENDING_PROPOSAL;
  const passed = p.checks.filter((c) => c.passed).length;

  return (
    <>
      <h2>
        Approvals <span className="badge mock">MOCK</span>
      </h2>
      <p className="muted">
        The agent proposes; the policy engine checks; a human approves. Nothing
        executes without all three. This proposal passed {passed}/{p.checks.length}{' '}
        policy checks.
      </p>
      <div className="card">
        <h2>Proposal {p.id}</h2>
        <p>
          <strong>Brief:</strong> {p.brief}
        </p>
        <p className="muted">
          Created {p.createdAt} · Portfolio ${p.portfolioUsd} (paper) · Cash{' '}
          {p.cashPct}%
        </p>
        <table>
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Weight</th>
              <th>Value</th>
              <th>Rationale</th>
            </tr>
          </thead>
          <tbody>
            {p.allocations.map((a) => (
              <tr key={a.symbol}>
                <td>
                  <strong>{a.symbol}</strong>
                </td>
                <td>{a.weightPct}%</td>
                <td>${a.usdValue.toFixed(2)}</td>
                <td>{a.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3>Policy checks</h3>
        <table>
          <tbody>
            {p.checks.map((c) => (
              <tr key={c.rule}>
                <td className={c.passed ? 'pass' : 'fail'}>
                  {c.passed ? 'PASS' : 'FAIL'}
                </td>
                <td>
                  <code>{c.rule}</code>
                </td>
                <td>{c.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Status:{' '}
          <strong>
            {status === 'pending'
              ? 'PENDING HUMAN APPROVAL'
              : status.toUpperCase()}
          </strong>
        </p>
        {status === 'pending' && (
          <>
            <button className="primary" onClick={() => setStatus('approved')}>
              Approve — execute in paper mode
            </button>
            <button className="danger" onClick={() => setStatus('rejected')}>
              Reject
            </button>
          </>
        )}
        {status === 'approved' && (
          <p className="pass">
            Approved (demo state only — not persisted yet). In the real flow
            this writes a signed approval record the execution layer verifies
            before any trade.
          </p>
        )}
        {status === 'rejected' && (
          <p className="fail">
            Rejected (demo state only). The refusal is written to the audit log
            in the real flow.
          </p>
        )}
      </div>
    </>
  );
}
