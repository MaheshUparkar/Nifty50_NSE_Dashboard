import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPrices, summarise, supabase } from './data.js';
import PriceChart from './PriceChart.jsx';

const money = (n) => (n == null ? '–' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pct = (n) => (n == null ? '–' : `${n >= 0 ? '▲' : '▼'} ${Math.abs(n).toFixed(2)}%`);
const tone = (n) => (n == null ? '' : n >= 0 ? 'up' : 'down');
const COLUMNS = [['symbol', 'Symbol'], ['price', 'Price (₹)'], ['change', 'Change'], ['volume', 'Volume']];

export default function App() {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'symbol', dir: 1 });
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      setRows(await fetchPrices());
      setStatus('ready');
    } catch (e) {
      setError(e.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const stocks = useMemo(() => summarise(rows), [rows]);
  const visible = useMemo(() => {
    const { key, dir } = sort;
    return stocks
      .filter((s) => s.symbol.toLowerCase().includes(query.trim().toLowerCase()))
      .sort((a, b) => (key === 'symbol' ? a.symbol.localeCompare(b.symbol) : (a[key] ?? -Infinity) - (b[key] ?? -Infinity)) * dir);
  }, [stocks, query, sort]);

  const latest = stocks.reduce((m, s) => (s.date > m ? s.date : m), '');
  const ranked = stocks.filter((s) => s.change != null && s.date === latest).sort((a, b) => b.change - a.change);
  const active = stocks.find((s) => s.symbol === selected) ?? visible[0];

  return (
    <main>
      <header>
        <div>
          <h1>Nifty 50 Agent</h1>
          <p className="muted">{latest ? `Latest data: ${latest}` : 'No data yet'}</p>
        </div>
        <button onClick={load} disabled={status === 'loading'}>{status === 'loading' ? 'Loading…' : 'Reload'}</button>
      </header>

      {!supabase && <p className="banner">Demo mode: these prices are made up. Add your Supabase keys to .env to see real data.</p>}
      {status === 'error' && <p className="banner error">Could not load prices: {error}</p>}
      {status === 'ready' && !stocks.length && <p className="banner">No rows returned. Check that the agent has run and that the table has a SELECT policy.</p>}

      <section className="cards">
        <Card title="Stocks tracked" value={stocks.length} />
        <Card title="Advancing / declining" value={`${ranked.filter((s) => s.change > 0).length} / ${ranked.filter((s) => s.change < 0).length}`} />
        <Card title="Top gainer" value={ranked[0]?.symbol ?? '–'} note={ranked[0] && pct(ranked[0].change)} tone={tone(ranked[0]?.change)} />
        <Card title="Top loser" value={ranked.at(-1)?.symbol ?? '–'} note={ranked.length ? pct(ranked.at(-1).change) : ''} tone={tone(ranked.at(-1)?.change)} />
      </section>

      {active && <PriceChart stock={active} />}

      <input type="search" aria-label="Search symbol" placeholder="Search symbol…" value={query} onChange={(e) => setQuery(e.target.value)} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {COLUMNS.map(([key, label]) => (
                <th key={key} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                  <button onClick={() => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }))}>
                    {label}{sort.key === key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.symbol} className={s.symbol === active?.symbol ? 'selected' : ''} onClick={() => setSelected(s.symbol)}>
                <td><button className="link">{s.symbol}</button></td>
                <td>{money(s.price)}</td>
                <td className={tone(s.change)}>{pct(s.change)}</td>
                <td>{s.volume == null ? '–' : Number(s.volume).toLocaleString('en-IN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

function Card({ title, value, note, tone = '' }) {
  return (
    <div className="card">
      <span className="muted">{title}</span>
      <strong>{value}</strong>
      {note && <span className={tone}>{note}</span>}
    </div>
  );
}
