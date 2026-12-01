import './globals.css';

export const metadata = {
  title: 'Breaker for cbStocks — Track 2, Base Stocks Maxxing',
  description:
    'Research-to-portfolio agent for Coinbase tokenized stocks on Base. Deterministic policy engine, paper mode by default, full audit trail.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <h1>Breaker for cbStocks</h1>
          <span className="badge paper">PAPER MODE — no real money</span>
          <nav>
            <a href="/">Overview</a>
            <a href="/holdings">Holdings</a>
            <a href="/approvals">Approvals</a>
            <a href="/audit">Audit log</a>
            <a href="/traction">Traction</a>
          </nav>
        </header>
        <div className="notice">
          This product does not enable trading for U.S. users (competition
          out-of-scope). All figures on this dashboard are{' '}
          <strong>MOCK demo data</strong> until the agent service is wired up —
          see <code>lib/api.ts</code>.
        </div>
        <main>{children}</main>
      </body>
    </html>
  );
}
