import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";

const ASSETS = [
  { symbol: "^GSPC", name: "S&P 500", category: "US Stocks", color: "#3b82f6" },
  { symbol: "^IXIC", name: "Nasdaq", category: "US Stocks", color: "#8b5cf6" },
  { symbol: "^DJI", name: "Dow Jones", category: "US Stocks", color: "#06b6d4" },
  { symbol: "GC=F", name: "Gold", category: "Commodities", color: "#d4a847" },
  { symbol: "CL=F", name: "Crude Oil", category: "Commodities", color: "#f97316" },
  { symbol: "^TNX", name: "10Y Treasury", category: "Bonds", color: "#6366f1" },
  { symbol: "DX-Y.NYB", name: "DXY (Dollar)", category: "Forex", color: "#10b981" },
  { symbol: "EURUSD=X", name: "EUR/USD", category: "Forex", color: "#22c55e" },
  { symbol: "GBPUSD=X", name: "GBP/USD", category: "Forex", color: "#34d399" },
  { symbol: "JPY=X", name: "USD/JPY", category: "Forex", color: "#6ee7b7" },
  { symbol: "SI=F", name: "Silver", category: "Commodities", color: "#94a3b8" },
  { symbol: "NG=F", name: "Natural Gas", category: "Commodities", color: "#fb923c" },
];

async function fetchQuote(symbol: string): Promise<any> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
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
      marketState: meta.marketState,
    };
  } catch {
    return null;
  }
}

async function fetchFearGreed(): Promise<any> {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1", {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const item = data?.data?.[0];
    if (!item) return null;
    return {
      value: parseInt(item.value),
      label: item.value_classification,
      timestamp: item.timestamp,
    };
  } catch {
    return null;
  }
}

export const market = new Hono()
  .get("/summary", async (c) => {
    const date = c.req.query("date") || new Date().toISOString().split("T")[0];

    // Check cache (5 min)
    const cached = await db
      .select()
      .from(schema.cachedReports)
      .where(and(eq(schema.cachedReports.date, date), eq(schema.cachedReports.type, "summary")))
      .limit(1);

    if (cached.length > 0) {
      const age = Date.now() - new Date(cached[0].createdAt).getTime();
      if (age < 5 * 60 * 1000) {
        return c.json(JSON.parse(cached[0].data), 200);
      }
    }

    const [fearGreed, ...quotes] = await Promise.allSettled([
      fetchFearGreed(),
      ...ASSETS.map((a) => fetchQuote(a.symbol)),
    ]);

    const assets = ASSETS.map((asset, i) => {
      const q = quotes[i].status === "fulfilled" ? quotes[i].value : null;
      const changePct = q?.changePct ?? 0;
      const bias = changePct > 0.3 ? "bullish" : changePct < -0.3 ? "bearish" : "neutral";
      return {
        ...asset,
        quote: q,
        bias,
      };
    });

    const fg = fearGreed.status === "fulfilled" ? fearGreed.value : null;

    // Market-wide sentiment
    const bullCount = assets.filter((a) => a.bias === "bullish").length;
    const bearCount = assets.filter((a) => a.bias === "bearish").length;
    const totalWithData = assets.filter((a) => a.quote !== null).length;
    const overallBias =
      bullCount > bearCount * 1.5 ? "bullish" : bearCount > bullCount * 1.5 ? "bearish" : "neutral";

    const response = {
      date,
      assets,
      fearGreed: fg,
      overallBias,
      sentimentBreakdown: {
        bullish: totalWithData > 0 ? Math.round((bullCount / totalWithData) * 100) : 50,
        bearish: totalWithData > 0 ? Math.round((bearCount / totalWithData) * 100) : 30,
        neutral: totalWithData > 0 ? Math.round(((totalWithData - bullCount - bearCount) / totalWithData) * 100) : 20,
      },
    };

    if (cached.length > 0) {
      await db.update(schema.cachedReports)
        .set({ data: JSON.stringify(response), createdAt: new Date() })
        .where(eq(schema.cachedReports.id, cached[0].id));
    } else {
      await db.insert(schema.cachedReports).values({ date, type: "summary", data: JSON.stringify(response) });
    }

    return c.json(response, 200);
  });
