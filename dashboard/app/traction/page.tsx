import { MOCK_TRACTION } from '../../lib/mock';

export default function TractionPage() {
  const t = MOCK_TRACTION;
  return (
    <>
      <h2>
        Traction board <span className="badge mock">MOCK</span>
      </h2>
      <p className="muted">{t.note}</p>
      <div className="grid">
        <div className="card">
          <h2>Paper trades</h2>
          <div className="big">{t.paperTrades}</div>
          <div className="muted">simulated fills, $0 real money</div>
        </div>
        <div className="card">
          <h2>Paper volume</h2>
          <div className="big">${t.paperVolumeUsd}</div>
          <div className="muted">simulated USD value</div>
        </div>
        <div className="card">
          <h2>Proposals generated</h2>
          <div className="big">{t.proposalsGenerated}</div>
          <div className="muted">refused by policy: {t.proposalsRefused}</div>
        </div>
        <div className="card">
          <h2>Kill-switch trips</h2>
          <div className="big">{t.killSwitchTrips}</div>
          <div className="muted">safety events, all logged</div>
        </div>
      </div>
      <p className="muted">
        Honest traction means real, non-self-dealing usage. Wash-trading your
        own paper fills to inflate these numbers would be metric manipulation —
        the competition disqualifies for it. This board stays on mock data until
        the agent ledger is wired in (see <code>lib/api.ts</code>).
      </p>
    </>
  );
}
