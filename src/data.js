import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;

// Trading day in India for a fetched_at timestamp. A value without an offset is read as UTC.
const istDay = (ts) => {
  const iso = /(Z|[+-]\d\d(:?\d\d)?)$/.test(ts) ? ts : `${ts}Z`;
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

// Made-up sample values, used only when Supabase is not configured.
function demoRows() {
  const base = { RELIANCE: 1400, TCS: 3100, HDFCBANK: 980, INFY: 1550, ICICIBANK: 1350, SBIN: 950, ITC: 410, LT: 3900 };
  const rows = [];
  for (let d = 29; d >= 0; d--) {
    const fetched_at = new Date(Date.now() - d * 864e5).toISOString();
    Object.entries(base).forEach(([symbol, p], i) => {
      rows.push({ symbol, fetched_at, price: p * (1 + Math.sin((30 - d) / 4 + i) * 0.03), volume: 1e6 + i * 250000 });
    });
  }
  return rows;
}

export async function fetchPrices() {
  if (!supabase) return demoRows();
  const since = new Date(Date.now() - 45 * 864e5).toISOString();
  const all = [];
  const size = 1000; // Supabase returns at most 1000 rows per request by default
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase
      .from('stock_prices')
      .select('symbol,price,fetched_at,volume')
      .gte('fetched_at', since)
      .order('fetched_at')
      .order('symbol')
      .range(from, from + size - 1);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length < size) return all;
  }
}

// One summary per symbol. If there are several fetches in a day, the last one counts.
export function summarise(rows) {
  const bySymbol = {};
  const sorted = [...rows].sort((a, b) => Date.parse(a.fetched_at) - Date.parse(b.fetched_at));
  for (const r of sorted) {
    const date = istDay(r.fetched_at);
    (bySymbol[r.symbol] ??= new Map()).set(date, { ...r, date, price: Number(r.price) });
  }
  return Object.entries(bySymbol).map(([symbol, days]) => {
    const list = [...days.values()];
    const last = list.at(-1);
    const prev = list.at(-2);
    const change = prev ? ((last.price - prev.price) / prev.price) * 100 : null;
    return { ...last, symbol, change, history: list.map((r) => ({ date: r.date, price: r.price })) };
  });
}
