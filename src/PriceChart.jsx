export default function PriceChart({ stock }) {
  const { symbol, history } = stock;
  const values = history.map((h) => h.price);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (i) => (history.length === 1 ? 300 : (i / (history.length - 1)) * 600);
  const y = (v) => (max === min ? 80 : 150 - ((v - min) / (max - min)) * 140);

  return (
    <section className="card chart">
      <strong>{symbol}</strong>
      <span className="muted">Price, {history[0].date} to {history.at(-1).date} · low ₹{min.toFixed(2)} · high ₹{max.toFixed(2)}</span>
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label={`${symbol} price trend`}>
        <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </section>
  );
}
