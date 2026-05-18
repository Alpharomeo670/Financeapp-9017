import { useRoute } from "wouter";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

type EcoRow = {
  label: string;
  period: string;
  prev: string | null;
  forecast: string | null;
  actual: string | null;
  note?: string;
};

const ECON_DATA: Record<string, { title: string; desc: string; rows: EcoRow[] }> = {
  growth: {
    title: "Economic Growth",
    desc: "GDP, PMI, Industrial Production — monthly data",
    rows: [
      { label: "US GDP QoQ",        period: "Q1 2026",  prev: "2.4%",  forecast: "-0.2%", actual: "-0.3%", note: "Tariff impact" },
      { label: "US ISM Mfg PMI",    period: "Apr 2026", prev: "49.0",  forecast: "48.5",  actual: "48.7" },
      { label: "US ISM Services",   period: "Apr 2026", prev: "50.8",  forecast: "50.6",  actual: "51.6", note: "Beat" },
      { label: "EU GDP QoQ",        period: "Q1 2026",  prev: "0.2%",  forecast: "0.4%",  actual: "0.4%", note: "Beat" },
      { label: "EU Mfg PMI",        period: "Apr 2026", prev: "48.6",  forecast: "48.7",  actual: "49.0", note: "Beat" },
      { label: "DE IFO Business",   period: "Apr 2026", prev: "86.7",  forecast: "87.0",  actual: "86.9" },
      { label: "UK GDP MoM",        period: "Feb 2026", prev: "0.1%",  forecast: "0.1%",  actual: "0.5%", note: "Big beat" },
      { label: "JP GDP QoQ",        period: "Q4 2025",  prev: "-0.3%", forecast: "-0.1%", actual: "-0.1%" },
      { label: "CN GDP YoY",        period: "Q1 2026",  prev: "5.4%",  forecast: "5.1%",  actual: "5.4%", note: "Beat" },
      { label: "CN Caixin Mfg PMI", period: "Apr 2026", prev: "51.2",  forecast: "50.8",  actual: "50.4" },
      { label: "CN NBS Mfg PMI",    period: "Apr 2026", prev: "50.5",  forecast: "49.8",  actual: "49.0", note: "Miss" },
      { label: "Global Mfg PMI",    period: "Apr 2026", prev: "50.3",  forecast: "50.2",  actual: "50.2" },
    ],
  },
  inflation: {
    title: "Inflation",
    desc: "CPI, PPI, PCE — price pressures across major economies",
    rows: [
      { label: "US CPI YoY",        period: "Apr 2026", prev: "2.4%",  forecast: "2.3%",  actual: "2.3%" },
      { label: "US Core CPI MoM",   period: "Apr 2026", prev: "0.4%",  forecast: "0.3%",  actual: "0.2%", note: "Below est" },
      { label: "US PPI MoM",        period: "Apr 2026", prev: "0.4%",  forecast: "-0.2%", actual: "-0.5%", note: "Big miss = disinflation" },
      { label: "US PCE YoY",        period: "Mar 2026", prev: "2.5%",  forecast: "2.2%",  actual: "2.3%" },
      { label: "EU Flash CPI YoY",  period: "Apr 2026", prev: "2.2%",  forecast: "2.2%",  actual: "2.2%" },
      { label: "EU Core CPI YoY",   period: "Apr 2026", prev: "2.4%",  forecast: "2.5%",  actual: "2.7%", note: "Beat — sticky" },
      { label: "UK CPI YoY",        period: "Mar 2026", prev: "2.8%",  forecast: "2.7%",  actual: "2.6%", note: "Cooling" },
      { label: "JP CPI YoY",        period: "Mar 2026", prev: "3.7%",  forecast: "3.5%",  actual: "3.6%" },
      { label: "CN CPI YoY",        period: "Apr 2026", prev: "-0.1%", forecast: "-0.1%", actual: "-0.1%", note: "Deflation" },
      { label: "DE CPI MoM",        period: "Apr 2026", prev: "0.3%",  forecast: "0.3%",  actual: "0.0%", note: "Deflation signal" },
    ],
  },
  jobs: {
    title: "Jobs & Labour",
    desc: "NFP, unemployment rate, wages — labor market health",
    rows: [
      { label: "US NFP",             period: "Apr 2026", prev: "185K",  forecast: "130K",  actual: "177K",  note: "Big beat" },
      { label: "US Unemployment",    period: "Apr 2026", prev: "4.2%",  forecast: "4.3%",  actual: "4.2%",  note: "Steady" },
      { label: "US Avg Hourly Earn", period: "Apr 2026", prev: "0.3%",  forecast: "0.3%",  actual: "0.2%" },
      { label: "US Initial Claims",  period: "May 10",   prev: "229K",  forecast: "230K",  actual: "229K" },
      { label: "UK Unemployment",    period: "Feb 2026", prev: "4.4%",  forecast: "4.5%",  actual: "4.4%",  note: "Steady" },
      { label: "UK Claimant Count",  period: "Mar 2026", prev: "5.9K",  forecast: "7.5K",  actual: null },
      { label: "EU Unemployment",    period: "Mar 2026", prev: "6.2%",  forecast: "6.2%",  actual: "6.2%" },
      { label: "AU Unemployment",    period: "Mar 2026", prev: "4.1%",  forecast: "4.2%",  actual: "4.1%",  note: "Resilient" },
      { label: "JP Unemployment",    period: "Mar 2026", prev: "2.4%",  forecast: "2.5%",  actual: "2.5%" },
      { label: "CN Urban Unemploy",  period: "Mar 2026", prev: "5.3%",  forecast: "5.3%",  actual: "5.2%", note: "Improving" },
    ],
  },
  consumer: {
    title: "Consumer",
    desc: "Retail sales, consumer confidence, spending data",
    rows: [
      { label: "US Retail Sales MoM", period: "Apr 2026", prev: "-0.9%", forecast: "0.0%",  actual: "0.1%", note: "Bounce" },
      { label: "US Mich Sentiment",   period: "May 2026", prev: "52.2",  forecast: "53.5",  actual: "57.0", note: "Beat" },
      { label: "CN Retail Sales YoY", period: "Mar 2026", prev: "4.0%",  forecast: "4.6%",  actual: "5.9%", note: "Big beat" },
      { label: "EU Retail Sales MoM", period: "Mar 2026", prev: "0.4%",  forecast: "0.2%",  actual: null },
      { label: "UK Retail Sales MoM", period: "Mar 2026", prev: "1.1%",  forecast: "-0.4%", actual: "-0.4%", note: "In line" },
      { label: "AU Retail Sales MoM", period: "Mar 2026", prev: "0.2%",  forecast: "0.4%",  actual: "0.3%" },
    ],
  },
};

function beatColor(actual: string | null, forecast: string | null) {
  if (!actual || !forecast) return "#555";
  const a = parseFloat(actual.replace("%", "").replace("K", "000").replace("B", "000000000"));
  const f = parseFloat(forecast.replace("%", "").replace("K", "000").replace("B", "000000000"));
  if (isNaN(a) || isNaN(f)) return "#f0f0f0";
  if (a > f) return "#22c55e";
  if (a < f) return "#ef4444";
  return "#f0f0f0";
}

export default function EconomicDataPage() {
  const [match, params] = useRoute("/economic/:type");
  const type = (params?.type ?? "growth") as keyof typeof ECON_DATA;
  const section = ECON_DATA[type] ?? ECON_DATA.growth;

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-xl text-[#f0f0f0]">{section.title}</h1>
        <p className="text-[#444] text-sm mt-0.5">{section.desc}</p>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-6 text-[9px] font-display tracking-widest text-[#333] px-5 py-3 border-b border-[#141414] bg-[#0a0a0a]">
          <div className="col-span-2">INDICATOR</div>
          <div className="text-right">PERIOD</div>
          <div className="text-right">PREV</div>
          <div className="text-right">FORECAST</div>
          <div className="text-right">ACTUAL</div>
        </div>
        {section.rows.map((row, i) => {
          const color = beatColor(row.actual, row.forecast);
          return (
            <div
              key={i}
              className="grid grid-cols-6 items-center px-5 py-3 border-b border-[#0f0f0f] hover:bg-[#0c0c0c] transition-colors last:border-0"
            >
              <div className="col-span-2">
                <div className="text-sm text-[#ccc]">{row.label}</div>
                {row.note && (
                  <div className="text-[10px] mt-0.5" style={{ color }}>
                    {row.note}
                  </div>
                )}
              </div>
              <div className="text-right font-mono text-xs text-[#444]">{row.period}</div>
              <div className="text-right font-mono text-xs text-[#555]">{row.prev ?? "—"}</div>
              <div className="text-right font-mono text-xs text-[#555]">{row.forecast ?? "—"}</div>
              <div className="text-right font-mono text-sm font-medium" style={{ color: row.actual ? color : "#333" }}>
                {row.actual ?? "pending"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-[#333]">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22c55e] inline-block" />Beat forecast</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#ef4444] inline-block" />Missed forecast</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#555] inline-block" />Pending / in-line</span>
      </div>
    </div>
  );
}
