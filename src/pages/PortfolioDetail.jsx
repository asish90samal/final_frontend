import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { portfolioAPI, tradeAPI, marketAPI } from '../services/api';

export default function PortfolioDetail() {
  const { id } = useParams();
  const portfolioId = Number(id);

  /* ================= STATE ================= */

  const [mode, setMode] = useState('BUY'); // BUY | SELL
  const [priceMode, setPriceMode] = useState('LIVE'); // LIVE | MANUAL

  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [manualPrice, setManualPrice] = useState('');

  const [livePrice, setLivePrice] = useState(null);
  const [holdings, setHoldings] = useState([]);

  /* ================= LOAD DATA ================= */

  useEffect(() => {
    loadHoldings();
  }, [portfolioId]);

  const loadHoldings = async () => {
    try {
      const res = await portfolioAPI.getHoldings(portfolioId);
      setHoldings(res.data);
    } catch {
      toast.error('Failed to load holdings');
    }
  };

  /* ================= HELPERS ================= */

  const currentHolding = holdings.find(h => h.symbol === symbol);
  const availableQty = currentHolding ? currentHolding.quantity : 0;

  const fetchLivePrice = async () => {
    if (!symbol) return toast.error('Enter symbol');
    try {
      const res = await marketAPI.getLivePrice(symbol);
      setLivePrice(res.data.price);
    } catch {
      toast.error('Unable to fetch live price');
    }
  };

  /* ================= VALIDATION ================= */

  const validateTrade = () => {
    if (!symbol) {
      toast.error('Enter stock symbol');
      return false;
    }

    if (quantity <= 0) {
      toast.error('Quantity must be greater than 0');
      return false;
    }

    if (mode === 'SELL' && quantity > availableQty) {
      toast.error(`Available quantity: ${availableQty}`);
      return false;
    }

    if (priceMode === 'MANUAL') {
      if (!manualPrice || Number(manualPrice) <= 0) {
        toast.error('Enter valid manual price');
        return false;
      }
    }

    return true;
  };

  /* ================= TRADE ACTION ================= */

  const executeTrade = async () => {
    if (!validateTrade()) return;

    try {
      const price =
        priceMode === 'MANUAL' ? Number(manualPrice) : undefined;

      if (mode === 'BUY') {
        await tradeAPI.buy(portfolioId, symbol, quantity, price);
        toast.success('Stock bought successfully');
      } else {
        await tradeAPI.sell(portfolioId, symbol, quantity, price);
        toast.success('Stock sold successfully');
      }

      setQuantity(1);
      setManualPrice('');
      setLivePrice(null);
      setSymbol('');
      loadHoldings();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Trade failed');
    }
  };

  const effectivePrice =
    priceMode === 'MANUAL' ? manualPrice : livePrice;

  const totalValue =
    effectivePrice ? (effectivePrice * quantity).toFixed(2) : '—';

  /* ================= UI ================= */

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-4xl font-bold">
        Client Portfolio #{portfolioId}
      </h1>

      {/* BUY / SELL TOGGLE */}
      <div className="flex gap-3">
        <button
          onClick={() => setMode('BUY')}
          className={`btn-secondary ${mode === 'BUY' && 'bg-success/30'}`}
        >
          Buy
        </button>
        <button
          onClick={() => setMode('SELL')}
          className={`btn-secondary ${mode === 'SELL' && 'bg-danger/30'}`}
        >
          Sell
        </button>
      </div>

      {/* TRADE CARD */}
      <div className="glass-card space-y-4 max-w-md">

        {/* PRICE MODE */}
        <div className="flex gap-3">
          <button
            onClick={() => setPriceMode('LIVE')}
            className={`btn-secondary ${priceMode === 'LIVE' && 'bg-primary/30'}`}
          >
            Live Price
          </button>
          <button
            onClick={() => setPriceMode('MANUAL')}
            className={`btn-secondary ${priceMode === 'MANUAL' && 'bg-primary/30'}`}
          >
            Manual Price
          </button>
        </div>

        {/* SYMBOL */}
        <input
          className="input-field"
          placeholder="Symbol "
          value={symbol}
          onChange={e => setSymbol(e.target.value.toUpperCase())}
        />

        {/* QUANTITY */}
        <input
          className="input-field"
          type="number"
          min="1"
          value={quantity}
          onChange={e => setQuantity(Number(e.target.value))}
          placeholder="Enter the quantity"
        />

        {/* AVAILABLE QTY TAG */}
        {mode === 'SELL' && (
          <p className="text-sm text-gray-400">
            Available Quantity: <b>{availableQty}</b>
          </p>
        )}

        {/* LIVE PRICE */}
        {priceMode === 'LIVE' && (
          <>
            <button onClick={fetchLivePrice} className="btn-secondary">
              Get Live Price
            </button>
            {livePrice && (
              <p className="font-semibold">Live Price: ₹{livePrice}</p>
            )}
          </>
        )}

        {/* MANUAL PRICE */}
        {priceMode === 'MANUAL' && (
          <input
            className="input-field"
            type="number"
            placeholder="Enter manual price"
            value={manualPrice}
            onChange={e => setManualPrice(e.target.value)}
          />
        )}

        {/* TOTAL */}
        <div className="flex justify-between text-sm">
          <span>Total Value</span>
          <span className="font-bold">₹{totalValue}</span>
        </div>

        {/* EXECUTE */}
        <button onClick={executeTrade} className="btn-primary">
          Confirm {mode}
        </button>
      </div>

      {/* HOLDINGS */}
      <div>
        <h3 className="text-xl font-bold mb-2">Holdings</h3>
        {holdings.length === 0 && (
          <p className="text-gray-400">No holdings yet</p>
        )}
        {holdings.map(h => (
          <div key={h.id} className="flex justify-between glass-card mb-2 p-3">
            <span>{h.symbol}</span>
            <span>Qty: {h.quantity}</span>
          </div>
        ))}
      </div>
    </div>
  );
}