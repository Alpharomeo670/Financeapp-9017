import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from "lucide-react";
import { DatePicker } from "../components/DatePicker";
import { BiasTag } from "../components/BiasTag";
import { Skeleton } from "../components/ui/Skeleton";
import { todayISO, formatPrice, formatPct, biasColor } from "../lib/utils";

const ASSETS = [
  { symbol: "^GSPC", name: "S&P 500", category: "US Stocks", color: "#3b82f6" },
  { symbol: "^IXIC", name: "Nasdaq", category: "US Stocks", color: "#8b5cf6" },
  { symbol: "^DJI", name: "Dow Jones", category: "US Stocks", color: "#06b6d4" },
  { symbol: "GC=F", name: "Gold", category: "Commodities", color: "#d4a847" },
  { symbol: "CL=F", name: "Crude Oil", category: "Commodities", color: "#f97316" },
  { symbol: "^TNX", name: "10Y Treasury", category: "Bonds", color: "#6366f1" },
  { symbol: "DX-Y.NYB", name: "DXY", category: "Forex", color: "#10b981" },
  { symbol: "EURUSD=X", name: "EUR/USD", category: "Forex", color: "#22c55e" },
  { symbol: "GBPUSD=X", name: "GBP/USD", category: "Forex", color: "#34d399" },
  { symbol: "JPY=X", name: "USD/JPY", category: "Forex", color: "#6ee7b7" },
  { symbol: "SI=F", name: "Silver", category: "Commodities", color: "#94a3b8" },
  { symbol: "NG=F", name: "Natural Gas", category: "Commodities", color: "#fb923c" },
];

export default function AnalysisPage() {
  const [date, setDate] = useState(todayISO());
  const [selected, setSelected] = useState(ASSETS[0].symbol);
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = ["All", "US Stocks", "Commodities", "Forex", "Bonds"];
  const filtered = activeCategory === "All" ? ASSETS : ASSETS.filter((a) => a.category === activeCategory);

  const { data, isLoading } = useQuery({
    queryKey: ["analysis", selected, date],
    queryFn: async () => {
      const res = await fetch(`/api/analysis/${encodeURIComponent(selected)}?date=${date}`);
      return res.json();
    },
    enabled: !!selected,
  });

  const selectedAsset = ASSETS.find((a) => a.symbol === selected);

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#f0f0f0]">Asset Analysis</h1>
          <p className="text-[#555] text-sm mt-0.5">Deep-dive per asset — technicals, bias, macro context</p>
        </div>
        <DatePicker value={date} onChange={setDate} />
      </div>

      <div className="flex gap-5">
        {/* Asset selector */}
        <div className="w-56 flex-shrink-0 space-y-2">
          <div className="flex gap-1 flex-wrap">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-2 py-0.5 rounded text-[11px] transition-colors border ${
                  activeCategory === cat
                    ? "bg-[#1a1a1a] border-[#2a2a2a] text-[#f0f0f0]"
                    : "border-[#141414] text-[#444] hover:text-[#666]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            {filtered.map((asset) => (
              <button
                key={asset.symbol}
                onClick={() => setSelected(asset.symbol)}
                className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-md border transition-colors ${
                  selected === asset.symbol
                    ? "border-[#2a2a2a] bg-[#141414] text-[#f0f0f0]"
                    : "border-transparent text-[#666] hover:text-[#aaa] hover:bg-[#0f0f0f] hover:border-[#141414]"
                }`}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: asset.color }} />
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{asset.name}</div>
                  <div className="text-[10px] text-[#444]">{asset.category}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Analysis panel */}
        <div className="flex-1 min-w-0 space-y-4">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
          ) : data ? (
            <AnalysisPanel data={data} asset={selectedAsset} />
          ) : (
            <div className="card p-8 text-center text-[#444]">Select an asset to view analysis</div>
          )}
        </div>
      </div>
    </div>
  );
}

function AnalysisPanel({ data, asset }: { data: any; asset: any }) {
  const [showHistory, setShowHistory] = useState(false);
  const q = data.quote;

  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="card p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center border border-[#1f1f1f]" style={{ background: `${asset?.color}15` }}>
              <span className="w-3 h-3 rounded-full" style={{ background: asset?.color }} />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-[#f0f0f0]">{data.name}</h2>
              <p className="text-xs text-[#555]">{data.description}</p>
            </div>
          </div>
          <BiasTag bias={data.bias} size="md" />
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div>
            <div className="text-[10px] text-[#444] mb-1 font-display tracking-wider">PRICE</div>
            <div className="font-mono text-xl font-medium text-[#f0f0f0]">
              {q ? formatPrice(q.price) : "—"}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#444] mb-1 font-display tracking-wider">CHANGE</div>
            <div className={`font-mono text-xl font-medium ${q?.changePct > 0 ? "text-[#22c55e]" : q?.changePct < 0 ? "text-[#ef4444]" : "text-[#888]"}`}>
              {q ? formatPct(q.changePct) : "—"}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#444] mb-1 font-display tracking-wider">DAY HIGH</div>
            <div className="font-mono text-sm text-[#888]">{q?.high ? formatPrice(q.high) : "—"}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#444] mb-1 font-display tracking-wider">DAY LOW</div>
            <div className="font-mono text-sm text-[#888]">{q?.low ? formatPrice(q.low) : "—"}</div>
          </div>
        </div>
      </div>

      {/* Technicals */}
      {data.technicals && (
        <div className="card p-5">
          <div className="text-xs text-[#444] mb-3 font-display tracking-wider">TECHNICAL ANALYSIS</div>
          <div className="grid grid-cols-4 gap-4 mb-4">
            <TechStat label="RSI (14)" value={data.technicals.rsi?.toString() || "—"} 
              accent={data.technicals.rsi > 70 ? "#ef4444" : data.technicals.rsi < 30 ? "#22c55e" : "#888"} />
            <TechStat label="SMA 20" value={data.technicals.sma20 ? formatPrice(data.technicals.sma20) : "—"} />
            <TechStat label="SMA 50" value={data.technicals.sma50 ? formatPrice(data.technicals.sma50) : "—"} />
            <TechStat label="30D Range %" value={data.technicals.positionInRange ? `${data.technicals.positionInRange.toFixed(1)}%` : "—"}
              accent={data.technicals.positionInRange > 70 ? "#22c55e" : data.technicals.positionInRange < 30 ? "#ef4444" : "#888"} />
          </div>
          <div className="flex items-center gap-2">
            <BiasTag bias={data.technicals.technicalBias} size="sm" />
            <span className="text-xs text-[#555]">{data.technicals.trend}</span>
          </div>

          {/* Price range bar */}
          {data.technicals.positionInRange !== undefined && (
            <div className="mt-3">
              <div className="flex justify-between text-[10px] text-[#444] mb-1">
                <span>30D Low: {formatPrice(data.technicals.low30)}</span>
                <span>30D High: {formatPrice(data.technicals.high30)}</span>
              </div>
              <div className="h-1.5 bg-[#141414] rounded-full overflow-hidden">
                <div className="h-full bg-[#3b82f6] rounded-full transition-all" style={{ width: `${data.technicals.positionInRange}%` }} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Macro summary */}
      <div className="card p-5">
        <div className="text-xs text-[#444] mb-3 font-display tracking-wider">MACRO SUMMARY</div>
        <p className="text-sm text-[#aaa] leading-relaxed">{data.macroSummary}</p>
      </div>

      {/* Crowd + Flow */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <div className="text-xs text-[#444] mb-2 font-display tracking-wider">CROWD SENTIMENT</div>
          <p className="text-xs text-[#888] leading-relaxed">{data.crowdSentiment}</p>
        </div>
        <div className="card p-4">
          <div className="text-xs text-[#444] mb-2 font-display tracking-wider">INSTITUTIONAL FLOW</div>
          <p className="text-xs text-[#888] leading-relaxed">{data.institutionalFlow}</p>
        </div>
      </div>

      {/* Bull vs Bear */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 border-l-2 border-l-[#22c55e]">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={14} className="text-[#22c55e]" />
            <span className="text-xs text-[#22c55e] font-display font-medium tracking-wider">BULL CASE</span>
          </div>
          <ul className="space-y-1.5">
            {data.bullCase.points.map((p: string, i: number) => (
              <li key={i} className="text-xs text-[#888] flex items-start gap-1.5">
                <span className="w-1 h-1 rounded-full bg-[#22c55e]/50 flex-shrink-0 mt-1.5" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-4 border-l-2 border-l-[#ef4444]">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={14} className="text-[#ef4444]" />
            <span className="text-xs text-[#ef4444] font-display font-medium tracking-wider">BEAR CASE</span>
          </div>
          <ul className="space-y-1.5">
            {data.bearCase.points.map((p: string, i: number) => (
              <li key={i} className="text-xs text-[#888] flex items-start gap-1.5">
                <span className="w-1 h-1 rounded-full bg-[#ef4444]/50 flex-shrink-0 mt-1.5" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Key drivers */}
      <div className="card p-4">
        <div className="text-xs text-[#444] mb-3 font-display tracking-wider">KEY MARKET DRIVERS</div>
        <div className="flex flex-wrap gap-2">
          {data.keyDrivers.map((d: string, i: number) => (
            <span key={i} className="text-xs px-2.5 py-1 rounded bg-[#141414] border border-[#1f1f1f] text-[#666]">
              {d}
            </span>
          ))}
        </div>
      </div>

      {/* Price history mini */}
      {data.history && data.history.length > 1 && (
        <div className="card p-4">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 text-xs text-[#444] font-display tracking-wider w-full text-left"
          >
            30-DAY PRICE HISTORY
            {showHistory ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          {showHistory && (
            <div className="mt-3 overflow-x-auto">
              <MiniChart history={data.history} color={asset?.color || "#3b82f6"} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TechStat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div>
      <div className="text-[10px] text-[#444] mb-1">{label}</div>
      <div className="font-mono text-sm font-medium" style={{ color: accent || "#888" }}>{value}</div>
    </div>
  );
}

function MiniChart({ history, color }: { history: any[]; color: string }) {
  const closes = history.map((h) => h.close).filter(Boolean);
  if (closes.length < 2) return null;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const w = 600;
  const h = 80;
  const padX = 4;
  const points = closes.map((c, i) => {
    const x = padX + (i / (closes.length - 1)) * (w - 2 * padX);
    const y = h - ((c - min) / range) * (h - 10) - 5;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="space-y-1">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: 80 }}>
        <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        <polyline points={`${padX},${h} ${points} ${w - padX},${h}`} fill={`${color}15`} stroke="none" />
      </svg>
      <div className="flex justify-between text-[10px] text-[#333] font-mono px-1">
        <span>{history[0]?.date}</span>
        <span>{history[history.length - 1]?.date}</span>
      </div>
    </div>
  );
}
