import React, { useState, useEffect, useCallback } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
} from 'chart.js';
import { Search } from 'lucide-react';

ChartJS.register(
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip
);

/* ===================== TIME CONFIG ===================== */

const TIME_CONFIG = {
  '1D': { range: '1d', interval: '5m' },
  '5D': { range: '5d', interval: '15m' },
  '1M': { range: '1mo', interval: '1d' },
  '3M': { range: '3mo', interval: '1d' },
  '6M': { range: '6mo', interval: '1d' },
  '1Y': { range: '1y', interval: '1wk' },
  '3Y': { range: '3y', interval: '1mo' },
  '5Y': { range: '5y', interval: '1mo' },
};

// Multiple CORS proxies as fallback
const CORS_PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
];

export default function Market() {
  const [symbol, setSymbol] = useState('RELIANCE.NS');
  const [input, setInput] = useState('RELIANCE.NS');
  const [range, setRange] = useState('1M');
  const [labels, setLabels] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* ===================== FETCH DATA WITH FALLBACK ===================== */

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { range: r, interval } = TIME_CONFIG[range];
      const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=${r}&interval=${interval}`;

      let json = null;
      let lastError = null;

      // Try each proxy until one works
      for (let i = 0; i < CORS_PROXIES.length; i++) {
        try {
          const proxyUrl = CORS_PROXIES[i](yahooUrl);
          console.log(`Trying proxy ${i + 1}...`);
          
          const res = await fetch(proxyUrl, {
            signal: AbortSignal.timeout(10000), // 10 second timeout
          });

          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          json = await res.json();
          
          if (json.chart?.result?.[0]) {
            console.log(`Proxy ${i + 1} succeeded`);
            break; // Success! Exit loop
          }
        } catch (e) {
          lastError = e;
          console.warn(`Proxy ${i + 1} failed:`, e.message);
          continue; // Try next proxy
        }
      }

      if (!json?.chart?.result?.[0]) {
        throw new Error(
          lastError?.message || 'Invalid symbol or all proxies failed'
        );
      }

      const result = json.chart.result[0];
      const timestamps = result.timestamp;
      const closePrices = result.indicators.quote[0].close;

      // Filter out null values
      const validData = timestamps
        .map((t, i) => ({
          timestamp: t,
          price: closePrices[i],
        }))
        .filter((item) => item.price !== null);

      if (validData.length === 0) {
        throw new Error('No valid price data available');
      }

      setLabels(
        validData.map((item) =>
          new Date(item.timestamp * 1000).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })
        )
      );
      setPrices(validData.map((item) => item.price));
    } catch (e) {
      setError(e.message);
      console.error('All fetch attempts failed:', e);
    } finally {
      setLoading(false);
    }
  }, [symbol, range]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  /* ===================== CHART ===================== */

  const data = {
    labels,
    datasets: [
      {
        data: prices,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.15)',
        tension: 0.3,
        fill: true,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
    scales: {
      x: {
        ticks: { color: '#9ca3af' },
        grid: { display: false },
      },
      y: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(255,255,255,0.1)' },
      },
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false,
    },
  };

  /* ===================== UI ===================== */

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-4xl font-bold ">Market Analysis</h1>

      {/* SEARCH */}
      <div className="glass-card flex gap-3 items-center">
        <Search className="text-gray-400" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setSymbol(input);
          }}
          placeholder="RELIANCE.NS | TCS.NS | ^NSEI | BTC-USD"
          className="flex-1 bg-transparent outline-none"
        />
        <button onClick={() => setSymbol(input)} className="btn-primary">
          Search
        </button>
      </div>

      {/* TIME RANGE */}
      <div className="flex flex-wrap gap-2">
        {Object.keys(TIME_CONFIG).map((t) => (
          <button
            key={t}
            onClick={() => setRange(t)}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              range === t
                ? 'bg-indigo-600 text-white'
                : 'bg-white/5 hover:bg-white/10'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* CHART */}
      <div className="glass-card" style={{ minHeight: '400px' }}>
        {loading && (
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-400">Loading data…</p>
          </div>
        )}
        {error && (
          <div className="flex flex-col items-center justify-center h-96 gap-3">
            <p className="text-red-400">Error: {error}</p>
            <button
              onClick={fetchHistory}
              className="px-4 py-2 bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-all"
            >
              Retry
            </button>
          </div>


        )}
        {!loading && !error && prices.length > 0 && (
          <div style={{ height: '400px' }}>
            <Line data={data} options={options} />
          </div>
        )}
        {!loading && !error && prices.length === 0 && (
          <div className="flex items-center justify-center h-96">
            <p className="text-gray-400">No data available</p>
          </div>
        )}
      </div>
    </div>
  );
}

