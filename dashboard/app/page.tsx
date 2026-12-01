import { MOCK_CASH_USD, MOCK_HOLDINGS, MOCK_PORTFOLIO_USD, MOCK_AUDIT } from '../lib/mock';

export default function OverviewPage() {
  const invested = MOCK_HOLDINGS.reduce((s, h) => s + h.usdValue, 0);
  return (
    <>
      <h2>Portfolio overview <span className="badge mock">MOCK</span></h2>
      <p className="muted">
        Paper portfolio — $500 of simulated money. Prices are the stale
        2026-11-29 NAV values from the official Base Tokenized Stocks API.
      </p>
      <div className="grid">
        <div className="card">
          <h2>Portfolio value (paper)</h2>
          <div className="big">${MOCK_PORTFOLIO_USD.toFixed(2)}</div>
        </div>
        <div className="card">
          <h2>Invested</h2>
          <div className="big">${invested.toFixed(2)}</div>
          <div className="muted">{MOCK_HOLDINGS.length} holdings, 9% each</div>
        </div>
        <div className="card">
          <h2>Cash reserve</h2>
          <div className="big">${MOCK_CASH_USD.toFixed(2)}</div>
          <div className="muted">10% — at the minimum, never below</div>
        </div>
        <div className="card">
          <h2>Kill switch</h2>
          <div className="big pass">DISENGAGED</div>
          <div className="muted">Daily loss cap 5% — a breach trips it</div>
        </div>
      </div>
      <h3>Latest audit events <span className="badge mock">MOCK</span></h3>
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
          {MOCK_AUDIT.slice(-5).map((e) => (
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
        Full log: <a href="/audit">Audit log page</a>. The real log is the
        hash-chained JSONL file at <code>agent/data/audit.jsonl</code>.
      </p>
    </>
  );
}
