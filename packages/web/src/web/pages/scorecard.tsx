import { useState } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  TrendingUp, TrendingDown, Minus, ChevronUp, ChevronDown,
  Activity, BarChart2, Users, Globe2, Zap,
} from "lucide-react";
import { Skeleton } from "../components/ui/Skeleton";
import { formatPrice, formatPct, todayISO } from "../lib/utils";

// ─── Asset definitions ──────────────────────────────────────────────────────

const ASSET_GROUPS = {
  indices: {
    label: "Indices",
    color: "#3b82f6",
    assets: [
      { symbol: "^GSPC",   name: "S&P 500",    flag: "US" },
      { symbol: "^IXIC",   name: "Nasdaq 100", flag: "US" },
      { symbol: "^DJI",    name: "Dow Jones",  flag: "US" },
      { symbol: "^RUT",    name: "Russell 2000", flag: "US" },
      { symbol: "^FTSE",   name: "FTSE 100",   flag: "UK" },
      { symbol: "^GDAXI",  name: "DAX",        flag: "DE" },
      { symbol: "^N225",   name: "Nikkei 225", flag: "JP" },
      { symbol: "^HSI",    name: "Hang Seng",  flag: "HK" },
    ],
  },
  commodities: {
    label: "Commodities",
    color: "#d4a847",
    assets: [
      { symbol: "GC=F",  name: "Gold",        flag: "XAU" },
      { symbol: "SI=F",  name: "Silver",      flag: "XAG" },
      { symbol: "CL=F",  name: "Crude Oil",   flag: "WTI" },
      { symbol: "BZ=F",  name: "Brent Oil",   flag: "BRT" },
      { symbol: "NG=F",  name: "Natural Gas", flag: "GAS" },
      { symbol: "HG=F",  name: "Copper",      flag: "CU" },
      { symbol: "ZW=F",  name: "Wheat",       flag: "WHT" },
    ],
  },
  forex: {
    label: "Forex",
    color: "#22c55e",
    assets: [
      { symbol: "EURUSD=X", name: "EUR/USD", flag: "EUR" },
      { symbol: "GBPUSD=X", name: "GBP/USD", flag: "GBP" },
      { symbol: "JPY=X",    name: "USD/JPY", flag: "JPY" },
      { symbol: "AUDUSD=X", name: "AUD/USD", flag: "AUD" },
      { symbol: "USDCAD=X", name: "USD/CAD", flag: "CAD" },
      { symbol: "USDCHF=X", name: "USD/CHF", flag: "CHF" },
      { symbol: "NZDUSD=X", name: "NZD/USD", flag: "NZD" },
      { symbol: "DX-Y.NYB", name: "DXY",     flag: "USD" },
    ],
  },
  bonds: {
    label: "Bonds",
    color: "#6366f1",
    assets: [
      { symbol: "^TNX", name: "US 10Y Yield", flag: "US" },
      { symbol: "^IRX", name: "US 3M Yield",  flag: "US" },
      { symbol: "^TYX", name: "US 30Y Yield", flag: "US" },
      { symbol: "^FVX", name: "US 5Y Yield",  flag: "US" },
    ],
  },
  crypto: {
    label: "Crypto",
    color: "#f59e0b",
    assets: [
      { symbol: "BTC-USD", name: "Bitcoin",  flag: "BTC" },
      { symbol: "ETH-USD", name: "Ethereum", flag: "ETH" },
      { symbol: "SOL-USD", name: "Solana",   flag: "SOL" },
      { symbol: "BNB-USD", name: "BNB",      flag: "BNB" },
    ],
  },
};

type GroupKey = keyof typeof ASSET_GROUPS;

// ─── Score gauge SVG ─────────────────────────────────────────────────────────
function ScoreGauge({ score, label, max = 100 }: { score: number; label: string; max?: number }) {
  const pct = Math.min(Math.max(score / max, 0), 1);
  const angle = -135 + pct * 270; // -135° to +135°
  const color = pct > 0.6 ? "#22c55e" : pct < 0.4 ? "#ef4444" : "#f59e0b";
  const r = 36;
  const cx = 50;
  const cy = 52;

  // Arc path
  const startAngle = -135 * (Math.PI / 180);
  const endAngle = (angle) * (Math.PI / 180);
  const x1 = cx + r * Math.cos(startAngle);
  const y1 = cy + r * Math.sin(startAngle);
  const x2 = cx + r * Math.cos(endAngle);
  const y2 = cy + r * Math.sin(endAngle);
  const largeArc = pct > 0.5 ? 1 : 0;

  // Full track arc (270°)
  const trackEnd = 135 * (Math.PI / 180);
  const tx2 = cx + r * Math.cos(trackEnd);
  const ty2 = cy + r * Math.sin(trackEnd);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 100 70" width="100" height="70">
        {/* Track */}
        <path
          d={`M ${x1} ${y1} A ${r} ${r} 0 1 1 ${tx2} ${ty2}`}
          fill="none" stroke="#1a1a1a" strokeWidth="5" strokeLinecap="round"
        />
        {/* Progress */}
        {pct > 0.01 && (
          <path
            d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
            fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
          />
        )}
        {/* Score */}
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#f0f0f0" fontSize="14" fontFamily="JetBrains Mono" fontWeight="600">
          {Math.round(score)}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="#555" fontSize="7" fontFamily="Syne">
          / {max}
        </text>
      </svg>
      <div className="text-[10px] text-[#555] font-display tracking-wider -mt-1">{label}</div>
    </div>
  );
}

// ─── Category score row ───────────────────────────────────────────────────────
function CategoryRow({
  icon: Icon,
  label,
  score,
  bias,
  detail,
}: {
  icon: React.ComponentType<any>;
  label: string;
  score: number;
  bias: "bullish" | "bearish" | "neutral";
  detail: string;
}) {
  const color = bias === "bullish" ? "#22c55e" : bias === "bearish" ? "#ef4444" : "#888";
  const barWidth = `${Math.round(score)}%`;
  return (
    <div className="py-3 border-b border-[#141414] last:border-0">
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <Icon size={12} className="text-[#444]" />
          <span className="text-[11px] font-display tracking-wider text-[#666]">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs" style={{ color }}>{score}/100</span>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded font-medium"
            style={{ background: `${color}15`, color, border: `1px solid ${color}25` }}
          >
            {bias.toUpperCase()}
          </span>
        </div>
      </div>
      <div className="h-1 bg-[#141414] rounded-full overflow-hidden mb-1.5">
        <div className="h-full rounded-full transition-all" style={{ width: barWidth, background: color }} />
      </div>
      <div className="text-[11px] text-[#444]">{detail}</div>
    </div>
  );
}

// ─── Monthly data row ─────────────────────────────────────────────────────────
function DataRow({
  label,
  actual,
  forecast,
  prev,
  period,
}: {
  label: string;
  actual: string | null;
  forecast: string | null;
  prev: string | null;
  period: string;
}) {
  const beat =
    actual && forecast
      ? parseFloat(actual) > parseFloat(forecast)
      : null;

  return (
    <div className="grid grid-cols-5 items-center py-2 border-b border-[#111] last:border-0 text-xs">
      <div className="col-span-2">
        <div className="text-[#bbb]">{label}</div>
        <div className="text-[10px] text-[#333]">{period}</div>
      </div>
      <div className="font-mono text-right text-[#666]">{prev ?? "—"}</div>
      <div className="font-mono text-right text-[#666]">{forecast ?? "—"}</div>
      <div className="font-mono text-right font-medium" style={{
        color: actual ? (beat === true ? "#22c55e" : beat === false ? "#ef4444" : "#f0f0f0") : "#333"
      }}>
        {actual ?? "pending"}
        {beat !== null && actual && (
          <span className="ml-1 text-[9px]">
            {beat ? "▲" : "▼"}
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ScorecardPage() {
  const [match, params] = useRoute("/scorecard/:category");
  const category = (params?.category as GroupKey) ?? "indices";
  const group = ASSET_GROUPS[category] ?? ASSET_GROUPS.indices;

  const [selected, setSelected] = useState(group.assets[0].symbol);

  // When switching categories, reset selection
  const currentAsset = group.assets.find((a) => a.symbol === selected) ?? group.assets[0];
  const symbol = currentAsset?.symbol ?? group.assets[0].symbol;

  const { data, isLoading } = useQuery({
    queryKey: ["scorecard", symbol],
    queryFn: async () => {
      const res = await fetch(`/api/scorecard/${encodeURIComponent(symbol)}`);
      return res.json();
    },
    enabled: !!symbol,
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div className="flex h-full min-h-screen">
      {/* Asset list panel */}
      <div className="w-[200px] flex-shrink-0 border-r border-[#141414] flex flex-col">
        <div className="px-4 py-3 border-b border-[#141414]">
          <div className="text-[10px] font-display tracking-widest text-[#444]">{group.label.toUpperCase()}</div>
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {group.assets.map((asset) => (
            <button
              key={asset.symbol}
              onClick={() => setSelected(asset.symbol)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors border-l-2 ${
                selected === asset.symbol
                  ? "bg-[#141414] text-[#f0f0f0] border-l-[#22c55e]"
                  : "text-[#555] hover:text-[#888] hover:bg-[#0a0a0a] border-l-transparent"
              }`}
            >
              <div
                className="w-5 h-5 rounded text-[9px] font-mono font-bold flex items-center justify-center flex-shrink-0"
                style={{
                  background: selected === asset.symbol ? `${group.color}20` : "#161616",
                  color: selected === asset.symbol ? group.color : "#333",
                  border: `1px solid ${selected === asset.symbol ? group.color + "40" : "#1a1a1a"}`,
                }}
              >
                {asset.flag.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-medium truncate">{asset.name}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Scorecard content */}
      <div className="flex-1 min-w-0 overflow-y-auto p-6 space-y-5">
        {isLoading ? (
          <ScorecardSkeleton />
        ) : data ? (
          <ScorecardContent data={data} asset={currentAsset} color={group.color} />
        ) : (
          <div className="text-[#333] text-sm p-8">Failed to load data.</div>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function ScorecardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <Skeleton className="h-24" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
      <Skeleton className="h-48" />
      <Skeleton className="h-48" />
    </div>
  );
}

// ─── Content ──────────────────────────────────────────────────────────────────
function ScorecardContent({ data, asset, color }: { data: any; asset: any; color: string }) {
  const q = data.quote;
  const overallScore = data.overallScore ?? 50;
  const overallBias = data.bias ?? "neutral";
  const biasColor = overallBias === "bullish" ? "#22c55e" : overallBias === "bearish" ? "#ef4444" : "#888";
  const BiasIcon = overallBias === "bullish" ? TrendingUp : overallBias === "bearish" ? TrendingDown : Minus;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display font-bold text-xl text-[#f0f0f0]">{data.name}</h1>
            <span
              className="flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium"
              style={{ background: `${biasColor}15`, color: biasColor, border: `1px solid ${biasColor}25` }}
            >
              <BiasIcon size={11} />
              {overallBias.toUpperCase()}
            </span>
          </div>
          <p className="text-[#444] text-sm mt-1">{data.description}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="font-mono text-2xl font-semibold text-[#f0f0f0]">
            {q ? formatPrice(q.price) : "—"}
          </div>
          <div className={`font-mono text-sm mt-0.5 ${q?.changePct > 0 ? "text-[#22c55e]" : q?.changePct < 0 ? "text-[#ef4444]" : "text-[#555]"}`}>
            {q ? formatPct(q.changePct) : "—"}
            {q?.change ? <span className="text-[#444] text-xs ml-1">({q.change > 0 ? "+" : ""}{q.change?.toFixed(2)})</span> : null}
          </div>
          <div className="text-[10px] text-[#333] mt-1">
            H: {q?.high ? formatPrice(q.high) : "—"} · L: {q?.low ? formatPrice(q.low) : "—"}
          </div>
        </div>
      </div>

      {/* Overall + category gauges */}
      <div className="card p-5">
        <div className="text-[10px] font-display tracking-widest text-[#444] mb-4">OVERALL ASSESSMENT</div>
        <div className="flex items-start gap-8">
          <ScoreGauge score={overallScore} label="OVERALL SCORE" max={100} />
          <div className="flex-1 grid grid-cols-2 gap-x-8">
            <CategoryRow
              icon={BarChart2}
              label="TECHNICAL"
              score={data.scores?.technical ?? 50}
              bias={data.techBias ?? "neutral"}
              detail={data.technicals?.trend ?? "Price action analysis based on SMAs, RSI and momentum."}
            />
            <CategoryRow
              icon={Users}
              label="INSTITUTIONAL / COT"
              score={data.scores?.institutional ?? 50}
              bias={data.institutionalBias ?? "neutral"}
              detail={data.institutionalFlow ?? "Net positioning from large speculators vs commercials."}
            />
            <CategoryRow
              icon={Globe2}
              label="ECONOMIC GROWTH"
              score={data.scores?.economicGrowth ?? 50}
              bias={data.growthBias ?? "neutral"}
              detail={data.macroSummary ?? "GDP, PMI and industrial production trends."}
            />
            <CategoryRow
              icon={Activity}
              label="INFLATION"
              score={data.scores?.inflation ?? 50}
              bias={data.inflationBias ?? "neutral"}
              detail={data.inflationSummary ?? "CPI, PPI and central bank rate expectations."}
            />
            <CategoryRow
              icon={Zap}
              label="JOBS / LABOUR"
              score={data.scores?.jobs ?? 50}
              bias={data.jobsBias ?? "neutral"}
              detail={data.jobsSummary ?? "NFP, unemployment rate and wage growth data."}
            />
            <CategoryRow
              icon={Users}
              label="CROWD SENTIMENT"
              score={data.scores?.sentiment ?? 50}
              bias={data.sentimentBias ?? "neutral"}
              detail={data.crowdSentiment ?? "Retail vs institutional positioning and options skew."}
            />
          </div>
        </div>
      </div>

      {/* Monthly economic data table */}
      {data.monthlyData && (
        <div className="card p-5">
          <div className="text-[10px] font-display tracking-widest text-[#444] mb-3">MONTHLY ECONOMIC DATA</div>
          {/* Header */}
          <div className="grid grid-cols-5 text-[9px] font-display tracking-wider text-[#333] pb-1.5 border-b border-[#141414] mb-1">
            <div className="col-span-2">INDICATOR</div>
            <div className="text-right">PREV</div>
            <div className="text-right">FORECAST</div>
            <div className="text-right">ACTUAL</div>
          </div>
          {data.monthlyData.map((row: any, i: number) => (
            <DataRow
              key={i}
              label={row.label}
              actual={row.actual}
              forecast={row.forecast}
              prev={row.prev}
              period={row.period}
            />
          ))}
        </div>
      )}

      {/* Bull vs Bear */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4" style={{ borderLeft: "2px solid #22c55e" }}>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={12} className="text-[#22c55e]" />
            <span className="text-[10px] font-display tracking-wider text-[#22c55e]">BULL CASE</span>
          </div>
          <ul className="space-y-2">
            {(data.bullCase?.points ?? []).map((p: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-[11px] text-[#666]">
                <span className="w-1 h-1 rounded-full bg-[#22c55e]/40 flex-shrink-0 mt-1.5" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-4" style={{ borderLeft: "2px solid #ef4444" }}>
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={12} className="text-[#ef4444]" />
            <span className="text-[10px] font-display tracking-wider text-[#ef4444]">BEAR CASE</span>
          </div>
          <ul className="space-y-2">
            {(data.bearCase?.points ?? []).map((p: string, i: number) => (
              <li key={i} className="flex items-start gap-2 text-[11px] text-[#666]">
                <span className="w-1 h-1 rounded-full bg-[#ef4444]/40 flex-shrink-0 mt-1.5" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Key drivers */}
      {data.keyDrivers?.length > 0 && (
        <div className="card p-4">
          <div className="text-[10px] font-display tracking-widest text-[#444] mb-3">KEY MARKET DRIVERS</div>
          <div className="flex flex-wrap gap-1.5">
            {data.keyDrivers.map((d: string, i: number) => (
              <span key={i} className="text-[11px] px-2.5 py-1 rounded bg-[#141414] border border-[#1f1f1f] text-[#555]">
                {d}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Mini price chart */}
      {data.history?.length > 2 && (
        <div className="card p-4">
          <div className="text-[10px] font-display tracking-widest text-[#444] mb-3">30-DAY PRICE</div>
          <MiniChart history={data.history} color={color} />
        </div>
      )}
    </div>
  );
}

function MiniChart({ history, color }: { history: any[]; color: string }) {
  const closes = history.map((h: any) => h.close).filter(Boolean);
  if (closes.length < 2) return null;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const W = 600; const H = 80; const pad = 4;
  const pts = closes
    .map((c, i) => {
      const x = pad + (i / (closes.length - 1)) * (W - 2 * pad);
      const y = H - ((c - min) / range) * (H - 12) - 6;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 80 }}>
        <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        <polyline
          points={`${pad},${H} ${pts} ${W - pad},${H}`}
          fill={`${color}12`}
          stroke="none"
        />
      </svg>
      <div className="flex justify-between text-[10px] text-[#333] font-mono px-1 mt-1">
        <span>{history[0]?.date}</span>
        <span>{history[history.length - 1]?.date}</span>
      </div>
    </div>
  );
}
