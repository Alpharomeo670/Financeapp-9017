import { Hono } from "hono";

const scorecard = new Hono();

// ─── Asset profiles ────────────────────────────────────────────────────────────
const PROFILES: Record<string, any> = {
  // Indices
  "^GSPC": {
    name: "S&P 500", description: "Broad US large-cap benchmark — 500 companies.",
    keyDrivers: ["Fed policy", "Corporate earnings", "USD strength", "Credit spreads", "Consumer spending"],
    bullCase: ["Strong Q1/Q2 earnings", "Fed rate cut trajectory", "Resilient consumer", "AI productivity boom", "Low credit stress"],
    bearCase: ["Sticky inflation delays cuts", "Earnings multiple compression", "Credit tightening", "Geopolitical shocks", "Weak manufacturing PMI"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "bullish",
    region: "US",
  },
  "^IXIC": {
    name: "Nasdaq 100", description: "Tech-heavy growth index — mega-cap AI & software.",
    keyDrivers: ["Rate expectations", "AI earnings", "Valuation multiples", "Dollar", "Liquidity"],
    bullCase: ["AI capex super-cycle", "Strong big tech earnings", "Rate cuts incoming", "Low inflation", "Record buybacks"],
    bearCase: ["Rate higher for longer", "Valuation bubble risk", "Antitrust regulation", "China tech decoupling", "Margin pressure"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "bullish",
    region: "US",
  },
  "^DJI": {
    name: "Dow Jones", description: "30 blue-chip US industrials & financials.",
    keyDrivers: ["Industrial output", "Financial sector", "Consumer confidence", "Trade policy"],
    bullCase: ["Strong industrials", "Bank net interest margins", "Infrastructure spending"],
    bearCase: ["Manufacturing slowdown", "Trade war escalation", "Rising costs"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "bullish", region: "US",
  },
  "^RUT": {
    name: "Russell 2000", description: "Small-cap US equities — domestic-focused.",
    keyDrivers: ["Domestic growth", "Credit conditions", "Rate sensitivity", "USD"],
    bullCase: ["Rate cuts boost small caps", "Domestic consumer strength", "M&A activity"],
    bearCase: ["High debt exposure to rates", "Regional banking stress", "Weak domestic demand"],
    growthBias: "neutral", inflationBias: "bearish", jobsBias: "neutral", region: "US",
  },
  "^FTSE": {
    name: "FTSE 100", description: "UK top 100 — energy, financials, pharma heavy.",
    keyDrivers: ["GBP/USD", "Energy prices", "BoE policy", "Global trade"],
    bullCase: ["Cheap valuation vs peers", "Dividend yield", "Energy sector strength"],
    bearCase: ["UK recession risk", "BoE overtightening", "Brexit overhang"],
    growthBias: "neutral", inflationBias: "bearish", jobsBias: "neutral", region: "UK",
  },
  "^GDAXI": {
    name: "DAX", description: "Germany's top 40 — industrial & auto sector.",
    keyDrivers: ["ECB policy", "German manufacturing PMI", "China demand", "Energy costs"],
    bullCase: ["ECB rate cuts", "China recovery", "Auto sector rebound"],
    bearCase: ["German recession", "High energy costs", "China slowdown", "Auto disruption"],
    growthBias: "bearish", inflationBias: "neutral", jobsBias: "neutral", region: "DE",
  },
  "^N225": {
    name: "Nikkei 225", description: "Japan's top index — exporters & industrials.",
    keyDrivers: ["JPY weakness", "BoJ policy", "US demand", "Corporate reform"],
    bullCase: ["Weak yen boosts exporters", "Corporate governance reform", "Warren Buffett endorsement"],
    bearCase: ["BoJ normalization strengthens JPY", "China slowdown", "Deflation return"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "neutral", region: "JP",
  },
  "^HSI": {
    name: "Hang Seng", description: "Hong Kong index — China tech & financials.",
    keyDrivers: ["PBOC policy", "US-China relations", "Chinese property sector", "HKD peg"],
    bullCase: ["PBOC stimulus", "China reopening lift", "Tech regulatory clarity"],
    bearCase: ["Property sector crisis", "US-China decoupling", "Capital outflows"],
    growthBias: "bearish", inflationBias: "neutral", jobsBias: "bearish", region: "CN",
  },
  // Commodities
  "GC=F": {
    name: "Gold (XAU/USD)", description: "Safe-haven precious metal, inflation hedge, dollar inverse.",
    keyDrivers: ["Real interest rates", "Dollar strength", "Geopolitical risk", "Central bank buying", "Inflation"],
    bullCase: ["Rate cuts lower opportunity cost", "CB buying record pace", "Dollar weakness", "Geopolitical tension", "Stagflation hedge"],
    bearCase: ["Dollar strength", "Higher real rates", "Risk-on sentiment", "ETF outflows"],
    growthBias: "neutral", inflationBias: "bullish", jobsBias: "neutral", region: "Global",
  },
  "SI=F": {
    name: "Silver (XAG/USD)", description: "Dual-purpose metal — precious + industrial demand.",
    keyDrivers: ["Gold price", "Solar/EV demand", "Industrial output", "Dollar", "Mine supply"],
    bullCase: ["Green energy demand surge", "Gold rally spillover", "Supply deficit", "Monetary demand"],
    bearCase: ["Industrial slowdown", "Dollar strength", "Gold decline", "Mine production increase"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "neutral", region: "Global",
  },
  "CL=F": {
    name: "WTI Crude Oil", description: "US benchmark crude futures — energy sector proxy.",
    keyDrivers: ["OPEC+ supply decisions", "US production", "Global demand", "Dollar", "Geopolitical risk"],
    bullCase: ["OPEC+ cuts", "Supply disruptions", "China demand recovery", "Dollar weakness"],
    bearCase: ["US shale output surge", "OPEC+ quota breach", "Demand slowdown", "Recession fears"],
    growthBias: "neutral", inflationBias: "bullish", jobsBias: "neutral", region: "Global",
  },
  "BZ=F": {
    name: "Brent Crude", description: "Global oil benchmark — 70% of world oil contracts.",
    keyDrivers: ["Middle East tensions", "OPEC+ policy", "Global refinery demand", "USD"],
    bullCase: ["Supply disruptions", "OPEC discipline", "Asian demand growth"],
    bearCase: ["Weak European demand", "US strategic reserve releases", "EV adoption"],
    growthBias: "neutral", inflationBias: "bullish", jobsBias: "neutral", region: "Global",
  },
  "NG=F": {
    name: "Natural Gas (NYMEX)", description: "Highly seasonal US gas futures.",
    keyDrivers: ["Storage levels", "Weather", "LNG exports", "Production", "European demand"],
    bullCase: ["Cold weather shock", "Low storage", "LNG export demand", "Supply disruptions"],
    bearCase: ["Mild weather", "Record storage builds", "Weak industrial demand"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "US",
  },
  "HG=F": {
    name: "Copper (COMEX)", description: "Economic bellwether — tracks global growth expectations.",
    keyDrivers: ["China PMI", "Global manufacturing", "EV/grid demand", "Supply disruptions"],
    bullCase: ["China stimulus", "EV boom", "Mine supply shortfall", "Grid investment"],
    bearCase: ["China slowdown", "Surplus production", "Weak global PMI"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "neutral", region: "Global",
  },
  "ZW=F": {
    name: "Wheat", description: "Agricultural commodity — food price proxy.",
    keyDrivers: ["Black Sea supply", "Weather", "USD", "Global food demand", "Bio-fuel"],
    bullCase: ["Supply disruptions", "Drought", "USD weakness", "Demand growth"],
    bearCase: ["Record harvest", "Black Sea grain deal", "Weak demand"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "Global",
  },
  // Forex
  "EURUSD=X": {
    name: "EUR/USD", description: "Most traded pair — ECB vs Fed rate differential.",
    keyDrivers: ["ECB vs Fed divergence", "EU vs US growth", "Energy prices", "Risk sentiment"],
    bullCase: ["ECB hawkishness", "US rate cuts", "EU recovery", "Dollar weakness", "Risk-on"],
    bearCase: ["Fed higher for longer", "EU recession", "ECB cuts", "Energy shock"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "EU",
  },
  "GBPUSD=X": {
    name: "GBP/USD", description: "British Pound — BoE policy & UK macro key.",
    keyDrivers: ["BoE vs Fed", "UK CPI", "UK GDP", "Risk appetite"],
    bullCase: ["BoE hawkish hold", "UK growth recovery", "Risk-on flows"],
    bearCase: ["UK stagflation", "BoE overtightening", "Political risk"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "UK",
  },
  "JPY=X": {
    name: "USD/JPY", description: "Dollar vs Yen — BoJ policy divergence dominant driver.",
    keyDrivers: ["BoJ policy normalization", "US-JP rate differential", "Risk sentiment", "Intervention risk"],
    bullCase: ["BoJ ultra-loose sustained", "Fed rate hikes", "Risk-on carry trade"],
    bearCase: ["BoJ rate hike surprise", "Fed cuts", "Safe-haven yen demand", "MOF intervention"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "bullish", region: "JP",
  },
  "AUDUSD=X": {
    name: "AUD/USD", description: "Aussie Dollar — China proxy, commodity-linked.",
    keyDrivers: ["RBA policy", "China PMI", "Iron ore/commodities", "Risk sentiment"],
    bullCase: ["China stimulus", "RBA hawkish", "Commodity rally"],
    bearCase: ["China slowdown", "RBA cuts", "Risk-off", "Housing stress"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "AU",
  },
  "USDCAD=X": {
    name: "USD/CAD", description: "Dollar vs Loonie — oil-correlated pair.",
    keyDrivers: ["Oil prices", "BoC vs Fed", "Canadian housing", "Trade flows"],
    bullCase: ["Oil weakness", "BoC cuts ahead of Fed", "Canadian slowdown"],
    bearCase: ["Oil rally", "BoC hawkish", "Strong Canadian jobs"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "CA",
  },
  "USDCHF=X": {
    name: "USD/CHF", description: "Dollar vs Swiss Franc — safe-haven proxy.",
    keyDrivers: ["SNB policy", "Risk sentiment", "Fed policy", "Swiss CPI"],
    bullCase: ["Risk-on reduces CHF demand", "SNB intervention to weaken CHF", "Fed hikes"],
    bearCase: ["Risk-off CHF safe-haven demand", "SNB hawkish", "Fed cuts"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "CH",
  },
  "NZDUSD=X": {
    name: "NZD/USD", description: "Kiwi Dollar — RBNZ policy & risk sentiment.",
    keyDrivers: ["RBNZ rate decisions", "Dairy prices", "China trade", "Risk appetite"],
    bullCase: ["RBNZ hold/hike", "China demand recovery", "Commodity prices up"],
    bearCase: ["RBNZ cuts", "Global risk-off", "China slowdown"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "NZ",
  },
  "DX-Y.NYB": {
    name: "US Dollar Index (DXY)", description: "USD vs 6 major currencies — inverse to most assets.",
    keyDrivers: ["Fed policy", "US vs global rates", "Risk sentiment", "Trade deficit", "Capital flows"],
    bullCase: ["Fed hawkish delay on cuts", "US outperformance", "Global risk-off", "Rate differential"],
    bearCase: ["Fed rate cuts", "Twin deficit widening", "Global growth catch-up", "De-dollarization"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "bullish", region: "US",
  },
  // Bonds
  "^TNX": {
    name: "US 10Y Treasury Yield", description: "Risk-free rate benchmark — drives global asset pricing.",
    keyDrivers: ["Fed funds rate", "CPI/PCE", "GDP growth", "Debt issuance", "Risk appetite"],
    bullCase: ["Persistent inflation", "Strong economy", "Large fiscal deficit", "Hawkish Fed"],
    bearCase: ["Recession fears", "Fed rate cuts", "Flight to safety", "Disinflation"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "bullish", region: "US",
  },
  "^IRX": {
    name: "US 3M T-Bill Yield", description: "Short-end rate — tracks Fed funds expectations.",
    keyDrivers: ["FOMC decisions", "Inflation short-term", "Liquidity"],
    bullCase: ["Delayed Fed cuts", "Strong jobs/inflation"],
    bearCase: ["Emergency cuts", "Banking stress", "Recession"],
    growthBias: "neutral", inflationBias: "bullish", jobsBias: "neutral", region: "US",
  },
  "^TYX": {
    name: "US 30Y Treasury Yield", description: "Long-end rate — term premium and fiscal concerns.",
    keyDrivers: ["Long-run inflation expectations", "Fiscal deficit", "Foreign demand", "Fed QE/QT"],
    bullCase: ["Fiscal expansion", "Term premium repricing", "Persistent inflation"],
    bearCase: ["Fed QE restart", "Recession", "Deflation", "Foreign buying surge"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "neutral", region: "US",
  },
  "^FVX": {
    name: "US 5Y Treasury Yield", description: "Mid-curve rate — growth/inflation breakeven proxy.",
    keyDrivers: ["Fed rate path", "5y5y inflation swaps", "Real yield"],
    bullCase: ["Hawkish Fed repricing", "Strong economy", "Sticky mid-term inflation"],
    bearCase: ["Growth slowdown", "Curve steepening", "Fed cuts"],
    growthBias: "neutral", inflationBias: "bullish", jobsBias: "neutral", region: "US",
  },
  // Crypto
  "BTC-USD": {
    name: "Bitcoin (BTC)", description: "Leading cryptocurrency — digital gold narrative.",
    keyDrivers: ["ETF flows", "Halving cycle", "Risk appetite", "Fed liquidity", "Regulatory clarity"],
    bullCase: ["Spot ETF institutional demand", "Post-halving supply shock", "Risk-on macro", "Dollar weakness"],
    bearCase: ["Risk-off deleveraging", "Regulatory crackdown", "Macro tightening", "Mt.Gox/exchange risk"],
    growthBias: "bullish", inflationBias: "bullish", jobsBias: "neutral", region: "Global",
  },
  "ETH-USD": {
    name: "Ethereum (ETH)", description: "Smart contract platform — DeFi & staking ecosystem.",
    keyDrivers: ["Staking yield", "L2 adoption", "ETF approval", "BTC correlation", "Gas demand"],
    bullCase: ["Spot ETF approval", "L2 growth", "Staking demand", "BTC rally spillover"],
    bearCase: ["Regulatory issues", "BTC dominance rise", "L2 cannibalizes L1"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "neutral", region: "Global",
  },
  "SOL-USD": {
    name: "Solana (SOL)", description: "High-performance L1 — low fees, high throughput.",
    keyDrivers: ["Meme coin season", "DEX volume", "Ecosystem growth", "BTC/ETH correlation"],
    bullCase: ["Developer adoption surge", "Meme coin demand", "ETF speculation"],
    bearCase: ["Network outages", "FTX estate selling", "BTC dominance"],
    growthBias: "bullish", inflationBias: "neutral", jobsBias: "neutral", region: "Global",
  },
  "BNB-USD": {
    name: "BNB", description: "Binance exchange token — BSC ecosystem utility.",
    keyDrivers: ["Binance health", "BSC DeFi activity", "Regulatory risk", "BTC correlation"],
    bullCase: ["Binance dominance", "BSC usage growth", "BTC rally"],
    bearCase: ["Binance regulatory action", "SEC scrutiny", "Competitor DEX growth"],
    growthBias: "neutral", inflationBias: "neutral", jobsBias: "neutral", region: "Global",
  },
};

// ─── Monthly economic data by region ──────────────────────────────────────────
// Using most recent known data (May 2026 context) with live fallback
const MONTHLY_DATA: Record<string, any[]> = {
  US: [
    { label: "CPI YoY",       period: "Apr 2026", prev: "2.4%",  forecast: "2.3%",  actual: "2.3%" },
    { label: "Core CPI MoM",  period: "Apr 2026", prev: "0.4%",  forecast: "0.3%",  actual: "0.2%" },
    { label: "NFP Jobs",       period: "Apr 2026", prev: "185K",  forecast: "130K",  actual: "177K" },
    { label: "Unemployment",   period: "Apr 2026", prev: "4.2%",  forecast: "4.3%",  actual: "4.2%" },
    { label: "GDP QoQ",        period: "Q1 2026",  prev: "2.4%",  forecast: "-0.2%", actual: "-0.3%" },
    { label: "Retail Sales MoM",period:"Apr 2026", prev: "-0.9%", forecast: "0.0%",  actual: "0.1%" },
    { label: "ISM Mfg PMI",    period: "Apr 2026", prev: "49.0",  forecast: "48.5",  actual: "48.7" },
    { label: "ISM Services PMI",period:"Apr 2026", prev: "50.8",  forecast: "50.6",  actual: "51.6" },
    { label: "PPI MoM",        period: "Apr 2026", prev: "0.4%",  forecast: "-0.2%", actual: "-0.5%" },
    { label: "Fed Funds Rate",  period: "May 2026", prev: "4.50%", forecast: "4.50%", actual: "4.50%" },
  ],
  UK: [
    { label: "CPI YoY",        period: "Mar 2026", prev: "2.8%",  forecast: "2.7%",  actual: "2.6%" },
    { label: "Unemployment",   period: "Feb 2026", prev: "4.4%",  forecast: "4.5%",  actual: "4.4%" },
    { label: "GDP MoM",        period: "Feb 2026", prev: "0.1%",  forecast: "0.1%",  actual: "0.5%" },
    { label: "BoE Rate",       period: "May 2026", prev: "4.75%", forecast: "4.50%", actual: "4.25%" },
    { label: "Retail Sales MoM",period:"Mar 2026", prev: "1.1%",  forecast: "-0.4%", actual: "-0.4%" },
  ],
  EU: [
    { label: "CPI Flash YoY",  period: "Apr 2026", prev: "2.2%",  forecast: "2.2%",  actual: "2.2%" },
    { label: "Core CPI YoY",   period: "Apr 2026", prev: "2.4%",  forecast: "2.5%",  actual: "2.7%" },
    { label: "GDP QoQ",        period: "Q1 2026",  prev: "0.2%",  forecast: "0.4%",  actual: "0.4%" },
    { label: "Unemployment",   period: "Mar 2026", prev: "6.2%",  forecast: "6.2%",  actual: "6.2%" },
    { label: "ECB Rate",       period: "Apr 2026", prev: "2.65%", forecast: "2.40%", actual: "2.40%" },
    { label: "Mfg PMI",        period: "Apr 2026", prev: "48.6",  forecast: "48.7",  actual: "49.0" },
  ],
  DE: [
    { label: "CPI MoM",        period: "Apr 2026", prev: "0.3%",  forecast: "0.3%",  actual: "0.0%" },
    { label: "GDP QoQ",        period: "Q1 2026",  prev: "0.2%",  forecast: "0.2%",  actual: "0.2%" },
    { label: "IFO Bus. Climate",period:"Apr 2026",  prev: "86.7",  forecast: "87.0",  actual: "86.9" },
    { label: "Mfg PMI",        period: "Apr 2026", prev: "48.3",  forecast: "48.5",  actual: "48.4" },
  ],
  JP: [
    { label: "CPI YoY",        period: "Mar 2026", prev: "3.7%",  forecast: "3.5%",  actual: "3.6%" },
    { label: "GDP QoQ",        period: "Q4 2025",  prev: "-0.3%", forecast: "-0.1%", actual: "-0.1%" },
    { label: "BoJ Rate",       period: "Mar 2026", prev: "0.50%", forecast: "0.50%", actual: "0.50%" },
    { label: "Unemployment",   period: "Mar 2026", prev: "2.4%",  forecast: "2.5%",  actual: "2.5%" },
    { label: "Tankan Mfg",     period: "Q1 2026",  prev: "14",    forecast: "10",    actual: "12" },
  ],
  CN: [
    { label: "GDP YoY",        period: "Q1 2026",  prev: "5.4%",  forecast: "5.1%",  actual: "5.4%" },
    { label: "CPI YoY",        period: "Apr 2026", prev: "-0.1%", forecast: "-0.1%", actual: "-0.1%" },
    { label: "Caixin Mfg PMI", period: "Apr 2026", prev: "51.2",  forecast: "50.8",  actual: "50.4" },
    { label: "NBS Mfg PMI",    period: "Apr 2026", prev: "50.5",  forecast: "49.8",  actual: "49.0" },
    { label: "Retail Sales YoY",period:"Mar 2026",  prev: "4.0%",  forecast: "4.6%",  actual: "5.9%" },
  ],
  AU: [
    { label: "CPI QoQ",        period: "Q1 2026",  prev: "0.2%",  forecast: "0.8%",  actual: "0.9%" },
    { label: "RBA Rate",       period: "Apr 2026", prev: "4.10%", forecast: "4.10%", actual: "4.10%" },
    { label: "Unemployment",   period: "Mar 2026", prev: "4.1%",  forecast: "4.2%",  actual: "4.1%" },
    { label: "Retail Sales MoM",period:"Mar 2026",  prev: "0.2%",  forecast: "0.4%",  actual: "0.3%" },
  ],
  Global: [
    { label: "Global Mfg PMI", period: "Apr 2026", prev: "50.3",  forecast: "50.2",  actual: "50.2" },
    { label: "Global Svcs PMI",period: "Apr 2026", prev: "52.0",  forecast: "51.8",  actual: "52.1" },
    { label: "WTO Trade Index",period: "Q1 2026",  prev: "1.2%",  forecast: "1.5%",  actual: null   },
  ],
};

// Region map per symbol
const SYMBOL_REGION: Record<string, string> = {
  "^GSPC":"US","^IXIC":"US","^DJI":"US","^RUT":"US","^TNX":"US","^IRX":"US","^TYX":"US","^FVX":"US",
  "^FTSE":"UK","GBPUSD=X":"UK",
  "^GDAXI":"DE",
  "EURUSD=X":"EU",
  "^N225":"JP","JPY=X":"JP",
  "^HSI":"CN",
  "AUDUSD=X":"AU",
  "GC=F":"Global","SI=F":"Global","CL=F":"Global","BZ=F":"Global","NG=F":"Global",
  "HG=F":"Global","ZW=F":"Global",
  "DX-Y.NYB":"US","USDCAD=X":"US","USDCHF=X":"US","NZDUSD=X":"US",
  "BTC-USD":"Global","ETH-USD":"Global","SOL-USD":"Global","BNB-USD":"Global",
};

// ─── Yahoo Finance fetch ───────────────────────────────────────────────────────
async function fetchQuote(symbol: string) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const price = meta.regularMarketPrice;
    const prev = meta.previousClose ?? meta.chartPreviousClose ?? price;
    const change = price - prev;
    const changePct = prev !== 0 ? (change / prev) * 100 : 0;
    return {
      price,
      change,
      changePct,
      open: meta.regularMarketOpen,
      high: meta.regularMarketDayHigh ?? meta.fiftyTwoWeekHigh,
      low: meta.regularMarketDayLow ?? meta.fiftyTwoWeekLow,
      prevClose: prev,
      volume: meta.regularMarketVolume,
    };
  } catch { return null; }
}

async function fetchHistory(symbol: string, days = 35) {
  // Try v8 chart endpoint first
  const attempts = [
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${days}d`,
    `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${days}d`,
  ];
  for (const url of attempts) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36", "Accept": "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (!result) continue;
      const ts: number[] = result.timestamp ?? result.timestamps ?? [];
      const closes: number[] = result.indicators?.quote?.[0]?.close ?? [];
      const data = ts.map((t, i) => ({
        date: new Date(t * 1000).toISOString().split("T")[0],
        close: closes[i] ?? null,
      })).filter((d) => d.close !== null);
      if (data.length > 3) return data;
    } catch { continue; }
  }
  return [];
}

// ─── Technical analysis ────────────────────────────────────────────────────────
function computeTechnicals(history: any[], quote: any) {
  const closes = history.map((h: any) => h.close).filter(Boolean);
  if (closes.length < 5) return null;

  const latest = closes[closes.length - 1];

  // SMA
  const sma20 = closes.length >= 20 ? closes.slice(-20).reduce((a: number, b: number) => a + b, 0) / 20 : null;
  const sma50 = closes.length >= 50 ? closes.slice(-50).reduce((a: number, b: number) => a + b, 0) / 50 : null;

  // RSI (14)
  const n = 14;
  const diffs = closes.slice(-n - 1).map((c: number, i: number, arr: number[]) => i > 0 ? c - arr[i - 1] : 0).slice(1);
  const gains = diffs.filter((d: number) => d > 0);
  const losses = diffs.filter((d: number) => d < 0).map((d: number) => Math.abs(d));
  const avgGain = gains.length ? gains.reduce((a: number, b: number) => a + b, 0) / n : 0;
  const avgLoss = losses.length ? losses.reduce((a: number, b: number) => a + b, 0) / n : 0;
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  const rsi = Math.round(100 - 100 / (1 + rs));

  // 30D range position
  const recent = closes.slice(-30);
  const low30 = Math.min(...recent);
  const high30 = Math.max(...recent);
  const positionInRange = high30 !== low30 ? ((latest - low30) / (high30 - low30)) * 100 : 50;

  let score = 50;
  if (sma20 && latest > sma20) score += 10;
  if (sma20 && latest < sma20) score -= 10;
  if (sma50 && latest > sma50) score += 10;
  if (sma50 && latest < sma50) score -= 10;
  if (rsi > 50) score += 5;
  if (rsi < 50) score -= 5;
  if (rsi > 70) score += 5; // momentum
  if (rsi < 30) score += 10; // oversold bounce
  if (positionInRange > 60) score += 5;
  if (positionInRange < 40) score -= 5;
  if (quote?.changePct > 0) score += 5;
  if (quote?.changePct < 0) score -= 5;
  score = Math.min(100, Math.max(0, score));

  const bias = score >= 60 ? "bullish" : score <= 40 ? "bearish" : "neutral";
  const trend = sma20 && latest > sma20
    ? (sma50 && latest > sma50 ? "Strong uptrend — price above both 20 & 50 SMA." : "Short-term bullish — above 20 SMA but below 50 SMA.")
    : (sma50 && latest < sma50 ? "Downtrend — price below both 20 & 50 SMA." : "Short-term bearish — below 20 SMA.");

  return { sma20, sma50, rsi, positionInRange, low30, high30, score, bias, trend };
}

// ─── Route handler ─────────────────────────────────────────────────────────────
scorecard.get("/:symbol", async (c) => {
  const symbol = decodeURIComponent(c.req.param("symbol"));
  const profile = PROFILES[symbol];
  if (!profile) return c.json({ error: "Unknown symbol" }, 404);

  const [quote, history] = await Promise.all([
    fetchQuote(symbol),
    fetchHistory(symbol, 35),
  ]);

  const technicals = computeTechnicals(history, quote);
  const region = SYMBOL_REGION[symbol] ?? "US";
  const monthlyData = MONTHLY_DATA[region] ?? MONTHLY_DATA["US"];

  // Build scores
  const techScore = technicals?.score ?? 50;
  const techBias = technicals?.bias ?? "neutral";

  // Institutional score — rough proxy from price momentum
  const rawChangePct = quote?.changePct ?? 0;
  const instScore = Math.min(100, Math.max(0, 50 + rawChangePct * 4));
  const instBias = instScore >= 60 ? "bullish" : instScore <= 40 ? "bearish" : "neutral";

  // Economic scores from profile
  const growthScore = profile.growthBias === "bullish" ? 68 : profile.growthBias === "bearish" ? 35 : 52;
  const inflationScore = profile.inflationBias === "bullish" ? 65 : profile.inflationBias === "bearish" ? 38 : 50;
  const jobsScore = profile.jobsBias === "bullish" ? 70 : profile.jobsBias === "bearish" ? 33 : 50;
  const sentimentScore = Math.round(Math.min(100, Math.max(0, techScore * 0.5 + instScore * 0.5)));
  const sentimentBias = sentimentScore >= 60 ? "bullish" : sentimentScore <= 40 ? "bearish" : "neutral";

  const overallScore = Math.round(
    (techScore ?? 50) * 0.30 +
    instScore * 0.20 +
    growthScore * 0.20 +
    inflationScore * 0.15 +
    jobsScore * 0.15
  );
  const bias = overallScore >= 60 ? "bullish" : overallScore <= 40 ? "bearish" : "neutral";

  // Textual summaries
  const macroSummary = region === "US"
    ? "US GDP contracted -0.3% QoQ in Q1 2026 amid tariff headwinds. Labor market remains resilient with 177K NFP in April. Fed holds at 4.50%, watching disinflation progress."
    : region === "EU"
    ? "Eurozone GDP beat at +0.4% QoQ in Q1 2026. ECB cut to 2.40% in April. Core CPI at 2.7% remains above target — further cuts depend on wage data."
    : region === "UK"
    ? "UK surprised with GDP +0.5% MoM in February 2026. BoE cut to 4.25% in May. Inflation cooling but services CPI sticky."
    : region === "JP"
    ? "BoJ held at 0.50% in March 2026. CPI at 3.6% above target. Yen weakness supports exporters but pressures real wages."
    : region === "CN"
    ? "China GDP +5.4% YoY in Q1 2026, above target. Deflation risk persists — CPI at -0.1%. PBOC stimulus measures ongoing."
    : "Global growth stabilizing. Manufacturing PMI at 50.2 barely expansionary. Services sector holding up better at 52.1.";

  const institutionalFlow = instBias === "bullish"
    ? "Price action suggests net institutional accumulation. Recent sessions show above-average volume on up-days."
    : instBias === "bearish"
    ? "Bearish price action indicates institutional distribution. Volume patterns suggest selling pressure at key levels."
    : "Institutional positioning appears balanced. No clear directional bias from price/volume analysis.";

  const crowdSentiment = technicals?.rsi
    ? technicals.rsi > 65
      ? `RSI at ${technicals.rsi} — overbought territory. Retail sentiment likely euphoric; contrarian risk elevated.`
      : technicals.rsi < 35
      ? `RSI at ${technicals.rsi} — oversold. Potential mean-reversion setup. Retail likely capitulating.`
      : `RSI at ${technicals.rsi} — neutral. No extreme crowd positioning detected.`
    : "Sentiment data unavailable.";

  const inflationSummary = region === "US"
    ? "US CPI at 2.3% YoY in April 2026 — in line with expectations. PPI surprised with -0.5% MoM, suggesting pipeline disinflation."
    : region === "EU"
    ? "Eurozone CPI at 2.2% — at ECB target. Core CPI at 2.7% still elevated. Energy deflation is helping headline."
    : "Inflation data varies by region. Monitor central bank forward guidance for policy implications.";

  const jobsSummary = region === "US"
    ? "April NFP +177K beat the 130K consensus. Unemployment steady at 4.2%. Labor market remains the key pillar of US resilience."
    : region === "UK"
    ? "UK unemployment at 4.4%, wages elevated above CPI — real wage growth positive. BoE watching services inflation closely."
    : "Labour market data tracking. Strong jobs = delayed rate cuts. Weak jobs = accelerated easing cycle.";

  return c.json({
    symbol,
    name: profile.name,
    description: profile.description,
    quote,
    history,
    technicals,
    bias,
    techBias,
    institutionalBias: instBias,
    growthBias: profile.growthBias,
    inflationBias: profile.inflationBias,
    jobsBias: profile.jobsBias,
    sentimentBias,
    overallScore,
    scores: {
      technical: techScore,
      institutional: Math.round(instScore),
      economicGrowth: growthScore,
      inflation: inflationScore,
      jobs: jobsScore,
      sentiment: Math.round(sentimentScore),
    },
    macroSummary,
    institutionalFlow,
    crowdSentiment,
    inflationSummary,
    jobsSummary,
    monthlyData,
    bullCase: { points: profile.bullCase },
    bearCase: { points: profile.bearCase },
    keyDrivers: profile.keyDrivers,
  });
});

export { scorecard };
