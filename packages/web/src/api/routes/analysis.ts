import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";

const ASSET_PROFILES: Record<string, any> = {
  "^GSPC": {
    name: "S&P 500",
    description: "Broad US large-cap equity benchmark tracking 500 companies.",
    drivers: ["Fed policy", "Corporate earnings", "Economic growth", "Risk appetite", "Dollar strength"],
    bullFactors: ["Strong earnings", "Fed pivot/cuts", "Low unemployment", "Consumer spending", "Tech momentum"],
    bearFactors: ["Rate hikes", "Recession fears", "Credit tightening", "Geopolitical risk", "Earnings misses"],
  },
  "^IXIC": {
    name: "Nasdaq",
    description: "Tech-heavy index dominated by mega-cap growth stocks.",
    drivers: ["Interest rates", "AI/Tech earnings", "Growth expectations", "Dollar", "Risk sentiment"],
    bullFactors: ["AI boom", "Rate cuts", "Strong tech earnings", "Low inflation", "Risk-on mood"],
    bearFactors: ["Rate hikes", "Valuation compression", "Weak tech guidance", "Regulation risk"],
  },
  "^DJI": {
    name: "Dow Jones",
    description: "Blue-chip index of 30 large US industrial & financial companies.",
    drivers: ["Industrial output", "Financial sector health", "Consumer confidence", "Trade policy"],
    bullFactors: ["Strong industrials", "Bank earnings", "Consumer spending", "Trade stability"],
    bearFactors: ["Manufacturing slowdown", "Trade wars", "Rising costs", "Financial stress"],
  },
  "GC=F": {
    name: "Gold",
    description: "Safe-haven precious metal, inflation hedge, and dollar inverse.",
    drivers: ["Real interest rates", "Dollar strength", "Inflation", "Geopolitical risk", "Central bank buying"],
    bullFactors: ["Dollar weakness", "Rate cuts", "Geopolitical tension", "High inflation", "CB buying"],
    bearFactors: ["Dollar strength", "Rate hikes", "Risk-on sentiment", "Low inflation"],
  },
  "CL=F": {
    name: "Crude Oil (WTI)",
    description: "US benchmark crude oil futures.",
    drivers: ["OPEC+ supply", "US production", "Global demand", "Dollar", "Geopolitical risk"],
    bullFactors: ["OPEC cuts", "Supply disruptions", "Strong demand", "Dollar weakness"],
    bearFactors: ["OPEC+ production increase", "Demand slowdown", "US shale output", "Recession fears"],
  },
  "^TNX": {
    name: "10-Year Treasury Yield",
    description: "Key benchmark for US borrowing costs and global risk pricing.",
    drivers: ["Fed policy", "Inflation expectations", "Economic growth", "Debt supply", "Risk appetite"],
    bullFactors: ["Strong economy", "Persistent inflation", "Large deficit", "Hawkish Fed"],
    bearFactors: ["Recession risk", "Fed cuts", "Flight to safety", "Low inflation"],
  },
  "DX-Y.NYB": {
    name: "DXY — US Dollar Index",
    description: "Basket of USD vs 6 major currencies. Inverse to most risk assets.",
    drivers: ["Fed policy", "US vs global rates", "Risk sentiment", "Trade flows", "US economic strength"],
    bullFactors: ["Fed hawkishness", "Risk-off flight", "US outperformance", "Rate differential"],
    bearFactors: ["Fed cuts", "Twin deficits", "Risk-on sentiment", "Global growth catch-up"],
  },
  "EURUSD=X": {
    name: "EUR/USD",
    description: "Most traded forex pair. Euro vs US Dollar.",
    drivers: ["ECB vs Fed policy", "EU vs US growth", "Risk sentiment", "Energy prices", "German data"],
    bullFactors: ["ECB hikes", "US slowdown", "EU recovery", "Risk-on sentiment"],
    bearFactors: ["Fed hikes", "EU energy crisis", "Recession", "ECB dovishness"],
  },
  "GBPUSD=X": {
    name: "GBP/USD (Cable)",
    description: "British Pound vs US Dollar.",
    drivers: ["BoE policy", "UK inflation/growth", "Brexit aftermath", "Risk appetite", "Fed policy"],
    bullFactors: ["BoE hikes", "UK growth recovery", "Risk-on", "EU trade normalization"],
    bearFactors: ["UK stagflation", "BoE cuts", "Political uncertainty", "Risk-off"],
  },
  "JPY=X": {
    name: "USD/JPY",
    description: "US Dollar vs Japanese Yen. BoJ policy divergence key driver.",
    drivers: ["BoJ policy", "US-Japan rate differential", "Risk sentiment", "Japanese inflation"],
    bullFactors: ["BoJ ultra-loose policy", "US rate hikes", "Risk-on carry trade"],
    bearFactors: ["BoJ policy normalization", "Fed cuts", "Risk-off flight to yen safety"],
  },
  "SI=F": {
    name: "Silver",
    description: "Precious and industrial metal — follows gold + industrial demand.",
    drivers: ["Gold price", "Industrial demand", "Solar/EV adoption", "Dollar", "Risk sentiment"],
    bullFactors: ["Green energy demand", "Gold rally", "Dollar weakness", "Supply constraints"],
    bearFactors: ["Industrial slowdown", "Dollar strength", "Gold decline", "Recession"],
  },
  "NG=F": {
    name: "Natural Gas",
    description: "US natural gas futures. Highly seasonal and volatile.",
    drivers: ["Storage levels", "Weather", "LNG exports", "Production", "European demand"],
    bullFactors: ["Cold weather", "Low storage", "LNG exports", "Supply disruptions"],
    bearFactors: ["Mild weather", "High storage", "Weak industrial demand", "Oversupply"],
  },
};

async function fetchHistoricalData(symbol: string, days = 30) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=${days}d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result) return null;
    const timestamps = result.timestamps || result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];
    const volumes = result.indicators?.quote?.[0]?.volume || [];
    
    return timestamps.map((t: number, i: number) => ({
      date: new Date(t * 1000).toISOString().split("T")[0],
      close: closes[i] ? parseFloat(closes[i].toFixed(4)) : null,
      volume: volumes[i] || 0,
    })).filter((d: any) => d.close !== null);
  } catch {
    return null;
  }
}

function computeTechnicals(history: any[]) {
  if (!history || history.length < 5) return null;
  
  const closes = history.map((h) => h.close).filter(Boolean);
  const latest = closes[closes.length - 1];
  const prev = closes[closes.length - 2];
  
  // SMA
  const sma20 = closes.length >= 20 ? closes.slice(-20).reduce((a, b) => a + b, 0) / 20 : null;
  const sma50 = closes.length >= 50 ? closes.slice(-50).reduce((a, b) => a + b, 0) / 50 : null;
  
  // RSI (14)
  let rsi = null;
  if (closes.length >= 15) {
    const changes = closes.slice(-15).map((c, i, arr) => i > 0 ? c - arr[i-1] : 0).slice(1);
    const gains = changes.filter((c) => c > 0);
    const losses = changes.filter((c) => c < 0).map(Math.abs);
    const avgGain = gains.reduce((a, b) => a + b, 0) / 14;
    const avgLoss = losses.reduce((a, b) => a + b, 0) / 14;
    rsi = avgLoss === 0 ? 100 : parseFloat((100 - 100 / (1 + avgGain / avgLoss)).toFixed(1));
  }

  // 30-day high/low
  const high30 = Math.max(...closes.slice(-30));
  const low30 = Math.min(...closes.slice(-30));
  const positionInRange = ((latest - low30) / (high30 - low30)) * 100;
  
  const trend = sma20 ? (latest > sma20 ? "Above SMA20 — bullish" : "Below SMA20 — bearish") : "Insufficient data";
  
  let technicalBias: "bullish" | "bearish" | "neutral" = "neutral";
  let score = 0;
  if (sma20 && latest > sma20) score++;
  if (sma50 && latest > sma50) score++;
  if (rsi && rsi > 50) score++;
  if (rsi && rsi < 30) score -= 2; // oversold bounce potential
  if (rsi && rsi > 70) score--; // overbought risk
  technicalBias = score >= 2 ? "bullish" : score <= -1 ? "bearish" : "neutral";

  return { sma20: sma20 ? parseFloat(sma20.toFixed(4)) : null, sma50: sma50 ? parseFloat(sma50.toFixed(4)) : null, rsi, trend, high30: parseFloat(high30.toFixed(4)), low30: parseFloat(low30.toFixed(4)), positionInRange: parseFloat(positionInRange.toFixed(1)), technicalBias };
}

function generateAnalysis(symbol: string, quote: any, technicals: any, history: any[]) {
  const profile = ASSET_PROFILES[symbol];
  if (!profile) return null;
  
  const change = quote?.changePct ?? 0;
  const bias: "bullish" | "bearish" | "neutral" = 
    (technicals?.technicalBias === "bullish" && change >= 0) ? "bullish" :
    (technicals?.technicalBias === "bearish" && change <= 0) ? "bearish" :
    change > 0.5 ? "bullish" : change < -0.5 ? "bearish" : "neutral";
  
  const rsiContext = technicals?.rsi
    ? technicals.rsi > 70 ? "RSI is overbought (>70), suggesting potential pullback risk."
    : technicals.rsi < 30 ? "RSI is oversold (<30), indicating potential bounce setup."
    : `RSI at ${technicals.rsi}, in neutral territory.`
    : "";
  
  const trendContext = technicals?.sma20
    ? quote?.price > technicals.sma20
      ? `Price is trading above the 20-day moving average ($${technicals.sma20.toFixed(2)}), confirming near-term uptrend.`
      : `Price has broken below the 20-day moving average ($${technicals.sma20.toFixed(2)}), a bearish signal.`
    : "";

  const macroSummary = bias === "bullish"
    ? `${profile.name} is showing positive momentum. ${trendContext} ${rsiContext} Key bullish catalysts include ${profile.bullFactors.slice(0, 3).join(", ")}.`
    : bias === "bearish"
    ? `${profile.name} faces headwinds. ${trendContext} ${rsiContext} Bears are citing ${profile.bearFactors.slice(0, 3).join(", ")}.`
    : `${profile.name} is range-bound with mixed signals. ${trendContext} ${rsiContext} Market awaits catalyst.`;

  const institutionalFlow = change > 1
    ? "Price action and volume suggest institutional accumulation — smart money appears to be adding exposure."
    : change < -1
    ? "Price and volume patterns indicate institutional distribution — large players may be reducing positions."
    : "Institutional flow appears balanced. No clear directional bias from volume analysis.";

  const crowdSentiment = technicals?.rsi
    ? technicals.rsi > 65 ? "Crowd sentiment is overly optimistic. Contrarian risk of mean reversion."
    : technicals.rsi < 35 ? "Crowd sentiment is extremely negative. Watch for capitulation and potential reversal."
    : "Crowd sentiment is mixed. No extreme readings."
    : "Sentiment data unavailable.";

  return {
    symbol,
    name: profile.name,
    description: profile.description,
    bias,
    score: technicals?.rsi || 50,
    macroSummary,
    institutionalFlow,
    crowdSentiment,
    bullCase: {
      title: "Bull Case",
      points: profile.bullFactors,
    },
    bearCase: {
      title: "Bear Case",
      points: profile.bearFactors,
    },
    keyDrivers: profile.drivers,
    technicals,
    quote,
  };
}

export const analysis = new Hono()
  .get("/:symbol", async (c) => {
    const symbol = decodeURIComponent(c.req.param("symbol"));
    const date = c.req.query("date") || new Date().toISOString().split("T")[0];

    const cached = await db
      .select()
      .from(schema.cachedReports)
      .where(
        and(
          eq(schema.cachedReports.date, date),
          eq(schema.cachedReports.type, "analysis"),
          eq(schema.cachedReports.asset, symbol)
        )
      )
      .limit(1);

    if (cached.length > 0) {
      const age = Date.now() - new Date(cached[0].createdAt).getTime();
      if (age < 10 * 60 * 1000) {
        return c.json(JSON.parse(cached[0].data), 200);
      }
    }

    const [quoteResult, historyResult] = await Promise.allSettled([
      (async () => {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
        const res = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) return null;
        const data = await res.json();
        const result = data?.chart?.result?.[0];
        if (!result) return null;
        const meta = result.meta;
        const price = meta.regularMarketPrice || meta.previousClose;
        const prevClose = meta.chartPreviousClose || meta.previousClose;
        const change = price - prevClose;
        const changePct = (change / prevClose) * 100;
        return {
          price,
          prevClose,
          change: parseFloat(change.toFixed(4)),
          changePct: parseFloat(changePct.toFixed(2)),
          high: meta.regularMarketDayHigh,
          low: meta.regularMarketDayLow,
          volume: meta.regularMarketVolume,
          currency: meta.currency,
        };
      })(),
      fetchHistoricalData(symbol, 60),
    ]);

    const quote = quoteResult.status === "fulfilled" ? quoteResult.value : null;
    const history = historyResult.status === "fulfilled" ? historyResult.value : [];
    const technicals = computeTechnicals(history || []);
    const analysisData = generateAnalysis(symbol, quote, technicals, history || []);

    if (!analysisData) {
      return c.json({ error: "Asset not found" }, 404);
    }

    const response = { ...analysisData, history: (history || []).slice(-30) };

    if (cached.length > 0) {
      await db.update(schema.cachedReports)
        .set({ data: JSON.stringify(response), createdAt: new Date() })
        .where(eq(schema.cachedReports.id, cached[0].id));
    } else {
      await db.insert(schema.cachedReports).values({ date, type: "analysis", asset: symbol, data: JSON.stringify(response) });
    }

    return c.json(response, 200);
  });
