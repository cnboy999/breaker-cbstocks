import { MOCK_HOLDINGS } from '../../lib/mock';

export default function HoldingsPage() {
  return (
    <>
      <h2>Holdings <span className="badge mock">MOCK</span></h2>
      <p className="muted">
        Paper holdings from the 2026-11-29 demo run. Every contract address was
        verified against the official Coinbase Tokenized Stocks API; prices are
        the stale NAV values returned that day — re-fetch live before any real use.
        AMDc was skipped in the demo: the API returned no NAV price, so the
        agent refused to guess one.
      </p>
      <table>
        <thead>
          <tr>
            <th>Symbol</th>
            <th>Name</th>
            <th>Weight</th>
            <th>Value (paper)</th>
            <th>Price (USD, stale NAV)</th>
            <th>Price source</th>
          </tr>
        </thead>
        <tbody>
          {MOCK_HOLDINGS.map((h) => (
            <tr key={h.symbol}>
              <td><strong>{h.symbol}</strong></td>
              <td>{h.name}</td>
              <td>{h.weightPct}%</td>
              <td>${h.usdValue.toFixed(2)}</td>
              <td>${h.priceUsd}</td>
              <td>{h.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        Verified classic (Aerodrome v2) USDC pools exist for AAPLc, NVDAc and
        SPCXc only. The other tokens have no verified pool yet — live execution
        must refuse them until their pools are located and verified.
      </p>
    </>
  );
}
