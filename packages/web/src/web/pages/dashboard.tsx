import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  TrendingUp, TrendingDown, Minus, Activity, AlertCircle,
  BarChart2, ChevronRight,
} from "lucide-react";
import { Skeleton } from "../components/ui/Skeleton";
import { formatPrice, formatPct, todayISO, biasColor } from "../lib/utils";

const QUICK_ASSETS = [
  { symbol: "^GSPC",    name: "S&P 500",   color: "#3b82f6",  category: "/scorecard/indices" },
  { symbol: "^IXIC",    name: "Nasdaq",    color: "#8b5cf6",  category: "/scorecard/indices" },
  { symbol: "^DJI",     name: "Dow Jones", color: "#06b6d4",  category: "/scorecard/indices" },
  { symbol: "GC=F",     name: "Gold",      color: "#d4a847",  category: "/scorecard/commodities" },
  { symbol: "CL=F",     name: "Oil (WTI)", color: "#f97316",  category: "/scorecard/commodities" },
  { symbol: "BTC-USD",  name: "Bitcoin",   color: "#f59e0b",  category: "/scorecard/crypto" },
  { symbol: "EURUSD=X", name: "EUR/USD",   color: "#22c55e",  category: "/scorecard/forex" },
  { symbol: "^TNX",     name: "10Y Yield", color: "#6366f1",  category: "/scorecard/bonds" },
  { symbol: "DX-Y.NYB", name: "DXY",      color: "#10b981",  category: "/scorecard/forex" },
];

export default function Dashboard() {
  const date = todayISO();

  const { data: market, isLoading: loadingMarket } = useQuery({
    queryKey: ["market-summary", date],
    queryFn: async () => {
      const res = await fetch(`/api/market/summary?date=${date}`);
      return res.json();
    },
  });

  const { data: calendar } = useQuery({
    queryKey: ["calendar", date],
    queryFn: async () => {
      const res = await fetch(`/api/calendar?date=${date}`);
      return res.json();
    },
  });

  const { data: news } = useQuery({
    queryKey: ["news", date],
    queryFn: async () => {
      const res = await fetch(`/api/news?date=${date}`);
      return res.json();
    },
  });

  const assets = market?.assets || [];
  const fg = market?.fearGreed;
  const highEvents = (calendar?.economic || []).filter((e: any) => e.impactLevel === "High").slice(0, 6);
  const topNews = (news?.articles || []).slice(0, 8);
  const sent = market?.sentimentBreakdown ?? { bullish: 50, bearish: 30, neutral: 20 };

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#f0f0f0]">Market Overview</h1>
          <p className="text-[#444] text-sm mt-0.5">
            {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        {fg && (
          <div className="card px-4 py-2.5 flex items-center gap-3">
            <div>
              <div className="text-[9px] font-display tracking-widest text-[#444]">FEAR & GREED</div>
              <div className="font-mono text-lg font-bold" style={{
                color: fg.value > 60 ? "#22c55e" : fg.value < 40 ? "#ef4444" : "#f59e0b"
              }}>
                {fg.value}
              </div>
            </div>
            <div className="text-xs text-[#555]">{fg.label}</div>
          </div>
        )}
      </div>

      {/* Overall bias */}
      {market?.overallBias && (
        <div className={`card p-4 flex items-center justify-between border-l-2 ${
          market.overallBias === "bullish" ? "border-l-[#22c55e]" :
          market.overallBias === "bearish" ? "border-l-[#ef4444]" : "border-l-[#555]"
        }`}>
          <div className="flex items-center gap-3">
            {market.overallBias === "bullish"
              ? <TrendingUp size={16} className="text-[#22c55e]" />
              : market.overallBias === "bearish"
              ? <TrendingDown size={16} className="text-[#ef4444]" />
              : <Minus size={16} className="text-[#555]" />}
            <div>
              <span className="text-sm font-display font-semibold text-[#ccc]">Overall Bias: </span>
              <span className="text-sm font-display font-bold" style={{ color: biasColor(market.overallBias) }}>
                {market.overallBias.toUpperCase()}
              </span>
            </div>
            <div className="flex h-1.5 w-48 rounded-full overflow-hidden gap-px ml-4">
              <div className="bg-[#22c55e]" style={{ width: `${sent.bullish}%` }} />
              <div className="bg-[#555]" style={{ width: `${sent.neutral}%` }} />
              <div className="bg-[#ef4444]" style={{ width: `${sent.bearish}%` }} />
            </div>
            <span className="text-[11px] text-[#444]">
              {sent.bullish}% bull · {sent.neutral}% neut · {sent.bearish}% bear
            </span>
          </div>
          <Link to="/scorecard/indices">
            <button className="flex items-center gap-1 text-[11px] text-[#444] hover:text-[#888] transition-colors">
              View Scorecards <ChevronRight size={11} />
            </button>
          </Link>
        </div>
      )}

      {/* Quick asset grid */}
      <div>
        <div className="text-[10px] font-display tracking-widest text-[#333] mb-3">QUICK OVERVIEW</div>
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-9">
          {QUICK_ASSETS.map((a) => {
            const found = assets.find((x: any) => x.symbol === a.symbol);
            const q = found?.quote;
            const bias = found?.bias ?? "neutral";
            return (
              <Link key={a.symbol} to={a.category}>
                <div className="card card-hover p-3 cursor-pointer">
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: a.color }} />
                    <span className="text-[10px] text-[#555] truncate">{a.name}</span>
                  </div>
                  <div className="font-mono text-sm font-medium text-[#f0f0f0]">
                    {q ? formatPrice(q.price) : loadingMarket ? "…" : "—"}
                  </div>
                  <div className={`font-mono text-[10px] mt-0.5 ${q?.changePct > 0 ? "text-[#22c55e]" : q?.changePct < 0 ? "text-[#ef4444]" : "text-[#444]"}`}>
                    {q ? formatPct(q.changePct) : ""}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 3-column bottom */}
      <div className="grid grid-cols-3 gap-4">
        {/* High impact events */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={11} className="text-[#ef4444]" />
            <span className="text-[10px] font-display tracking-widest text-[#444]">HIGH IMPACT EVENTS</span>
          </div>
          {highEvents.length === 0 ? (
            <p className="text-[#333] text-xs">No high-impact events today</p>
          ) : (
            <div className="space-y-2">
              {highEvents.map((ev: any, i: number) => (
                <div key={i} className="flex items-start gap-2 py-1.5 border-b border-[#111] last:border-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] flex-shrink-0 mt-1.5" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-[#bbb] truncate">{ev.event}</div>
                    <div className="text-[10px] text-[#444]">{ev.currency} · {ev.time || "TBD"}</div>
                  </div>
                  {ev.actual && (
                    <span className="font-mono text-xs text-[#22c55e] flex-shrink-0">{ev.actual}</span>
                  )}
                </div>
              ))}
            </div>
          )}
          <Link to="/calendar">
            <div className="mt-3 text-[10px] text-[#333] hover:text-[#555] flex items-center gap-1 transition-colors cursor-pointer">
              Full calendar <ChevronRight size={10} />
            </div>
          </Link>
        </div>

        {/* Economic data snapshot */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart2 size={11} className="text-[#3b82f6]" />
            <span className="text-[10px] font-display tracking-widest text-[#444]">LATEST ECONOMIC DATA</span>
          </div>
          <div className="space-y-0">
            {[
              { label: "US CPI YoY",    period: "Apr",  actual: "2.3%", prev: "2.4%", beat: false },
              { label: "US NFP",        period: "Apr",  actual: "177K", prev: "185K", beat: true  },
              { label: "US GDP QoQ",    period: "Q1",   actual: "-0.3%",prev: "2.4%", beat: false },
              { label: "US PPI MoM",    period: "Apr",  actual: "-0.5%",prev: "0.4%", beat: false },
              { label: "EU CPI YoY",    period: "Apr",  actual: "2.2%", prev: "2.2%", beat: null  },
              { label: "CN GDP YoY",    period: "Q1",   actual: "5.4%", prev: "5.4%", beat: true  },
            ].map((row, i) => (
              <div key={i} className="grid grid-cols-4 items-center py-1.5 border-b border-[#0f0f0f] last:border-0">
                <div className="col-span-2 text-[11px] text-[#888]">{row.label}</div>
                <div className="text-[10px] text-[#333] text-right">{row.prev}</div>
                <div className="text-right font-mono text-[11px] font-medium" style={{
                  color: row.beat === true ? "#22c55e" : row.beat === false ? "#ef4444" : "#888"
                }}>
                  {row.actual}
                </div>
              </div>
            ))}
          </div>
          <Link to="/economic/growth">
            <div className="mt-3 text-[10px] text-[#333] hover:text-[#555] flex items-center gap-1 transition-colors cursor-pointer">
              Full economic data <ChevronRight size={10} />
            </div>
          </Link>
        </div>

        {/* News */}
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity size={11} className="text-[#8b5cf6]" />
            <span className="text-[10px] font-display tracking-widest text-[#444]">LATEST HEADLINES</span>
          </div>
          <div className="space-y-2">
            {topNews.length === 0 ? (
              <p className="text-[#333] text-xs">Loading...</p>
            ) : topNews.map((article: any) => (
              <a
                key={article.id}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1.5 border-b border-[#0f0f0f] last:border-0 group"
              >
                <div className="flex items-start gap-1.5">
                  <span
                    className="text-[8px] px-1 py-0.5 rounded flex-shrink-0 mt-0.5 font-medium"
                    style={{
                      background: `${article.sourceColor}15`,
                      color: article.sourceColor,
                      border: `1px solid ${article.sourceColor}20`,
                    }}
                  >
                    {article.source}
                  </span>
                  <span className="text-[11px] text-[#666] group-hover:text-[#aaa] transition-colors line-clamp-2 leading-relaxed">
                    {article.title}
                  </span>
                </div>
              </a>
            ))}
          </div>
          <Link to="/news">
            <div className="mt-3 text-[10px] text-[#333] hover:text-[#555] flex items-center gap-1 transition-colors cursor-pointer">
              All news <ChevronRight size={10} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
