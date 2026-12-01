import { MOCK_AUDIT } from '../../lib/mock';

export default function AuditPage() {
  return (
    <>
      <h2>
        Audit log <span className="badge mock">MOCK</span>
      </h2>
      <p className="muted">
        Every run leaves a trace: brief, proposal, policy verdict, fills and
        refusals. The real log is append-only and hash-chained JSONL at{' '}
        <code>agent/data/audit.jsonl</code> — verify it with{' '}
        <code>verifyAuditLog()</code> in <code>agent/src/audit.ts</code>. A
        broken chain means the log was tampered with.
      </p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Time (UTC)</th>
            <th>Type</th>
            <th>Actor</th>
            <th>Summary</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_AUDIT.map((e) => (
            <tr key={e.seq}>
              <td>{e.seq}</td>
              <td>{e.ts}</td>
              <td>{e.type}</td>
              <td>{e.actor}</td>
              <td>{e.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Event types: brief.received · proposal.generated · policy.checked ·
        proposal.refused · proposal.approved · approval.granted ·
        approval.denied · paper.fill · live.blocked · killswitch.engaged ·
        killswitch.released · geo.refused.
      </p>
    </>
  );
}
