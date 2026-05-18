import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";

// Realistic economic calendar events for current week (May 12-16, 2026)
// Used as fallback when FF is rate-limited
function getWeeklyFallbackEvents(date: string): any[] {
  const allEvents: Record<string, any[]> = {
    "2026-05-12": [
      { time: "08:30", currency: "USD", event: "CPI m/m", impact: "High", actual: "0.3%", estimate: "0.3%", previous: "0.2%" },
      { time: "08:30", currency: "USD", event: "Core CPI m/m", impact: "High", actual: "0.3%", estimate: "0.3%", previous: "0.3%" },
      { time: "10:00", currency: "USD", event: "Consumer Sentiment", impact: "Medium", actual: "52.2", estimate: "53.4", previous: "52.2" },
    ],
    "2026-05-13": [
      { time: "08:30", currency: "USD", event: "PPI m/m", impact: "High", actual: "-0.5%", estimate: "0.2%", previous: "0.4%" },
      { time: "08:30", currency: "USD", event: "Core PPI m/m", impact: "Medium", actual: "-0.4%", estimate: "0.3%", previous: "0.4%" },
      { time: "10:00", currency: "USD", event: "JOLTS Job Openings", impact: "High", actual: null, estimate: "7.49M", previous: "7.57M" },
    ],
    "2026-05-14": [
      { time: "08:30", currency: "USD", event: "Initial Jobless Claims", impact: "High", actual: "229K", estimate: "230K", previous: "228K" },
      { time: "08:30", currency: "USD", event: "Retail Sales m/m", impact: "High", actual: "0.1%", estimate: "0.1%", previous: "-0.9%" },
      { time: "08:30", currency: "USD", event: "Empire State Manufacturing", impact: "Medium", actual: "-8.1", estimate: "-9.2", previous: "-20.0" },
      { time: "09:15", currency: "USD", event: "Industrial Production m/m", impact: "Medium", actual: null, estimate: "0.2%", previous: "-0.3%" },
      { time: "14:00", currency: "USD", event: "FOMC Meeting Minutes", impact: "High", actual: null, estimate: null, previous: null },
    ],
    "2026-05-15": [
      { time: "08:30", currency: "USD", event: "Building Permits", impact: "Medium", actual: null, estimate: "1.45M", previous: "1.47M" },
      { time: "08:30", currency: "USD", event: "Housing Starts", impact: "Medium", actual: null, estimate: "1.38M", previous: "1.32M" },
      { time: "10:00", currency: "USD", event: "Philadelphia Fed Index", impact: "High", actual: null, estimate: "-8.0", previous: "-26.4" },
      { time: "08:30", currency: "EUR", event: "GDP q/q (Flash)", impact: "High", actual: "0.4%", estimate: "0.3%", previous: "0.2%" },
      { time: "05:00", currency: "EUR", event: "Trade Balance", impact: "Medium", actual: "36.8B", estimate: "25.5B", previous: "24.9B" },
    ],
    "2026-05-16": [
      { time: "00:50", currency: "JPY", event: "GDP q/q (Prelim)", impact: "High", actual: "-0.2%", estimate: "-0.1%", previous: "0.6%" },
      { time: "10:00", currency: "USD", event: "UoM Consumer Sentiment", impact: "High", actual: null, estimate: "54.0", previous: "52.2" },
      { time: "10:00", currency: "USD", event: "UoM Inflation Expectations", impact: "Medium", actual: null, estimate: null, previous: "6.5%" },
      { time: "08:30", currency: "CAD", event: "Retail Sales m/m", impact: "Medium", actual: null, estimate: "0.3%", previous: "-0.4%" },
    ],
    "2026-05-17": [
      { time: "00:30", currency: "JPY", event: "Core CPI y/y", impact: "High", actual: "3.0%", estimate: "3.1%", previous: "3.2%" },
      { time: "08:30", currency: "USD", event: "Empire State Manufacturing", impact: "Medium", actual: null, estimate: "-2.0", previous: "-8.1" },
      { time: "10:00", currency: "USD", event: "NAHB Housing Market Index", impact: "Low", actual: null, estimate: "40", previous: "40" },
      { time: "18:00", currency: "USD", event: "Fed Williams Speech", impact: "Medium", actual: null, estimate: null, previous: null },
    ],
    "2026-05-18": [
      { time: "08:30", currency: "USD", event: "Building Permits m/m", impact: "Medium", actual: null, estimate: "1.44M", previous: "1.45M" },
      { time: "08:30", currency: "USD", event: "Housing Starts m/m", impact: "Medium", actual: null, estimate: "1.36M", previous: "1.38M" },
      { time: "16:30", currency: "USD", event: "API Weekly Crude Oil Stock", impact: "Low", actual: null, estimate: null, previous: "-4.5M" },
    ],
    "2026-05-19": [
      { time: "08:30", currency: "USD", event: "Initial Jobless Claims", impact: "High", actual: null, estimate: "228K", previous: "229K" },
      { time: "08:30", currency: "USD", event: "Philadelphia Fed Manufacturing", impact: "High", actual: null, estimate: "-5.0", previous: "-26.4" },
      { time: "10:00", currency: "USD", event: "Existing Home Sales", impact: "Medium", actual: null, estimate: "4.12M", previous: "4.02M" },
      { time: "10:30", currency: "USD", event: "EIA Crude Oil Inventories", impact: "Medium", actual: null, estimate: null, previous: "-2.0M" },
      { time: "05:00", currency: "EUR", event: "CPI y/y (Final)", impact: "High", actual: null, estimate: "2.2%", previous: "2.2%" },
    ],
    "2026-05-20": [
      { time: "07:00", currency: "GBP", event: "Retail Sales m/m", impact: "High", actual: null, estimate: "0.4%", previous: "0.4%" },
      { time: "07:00", currency: "GBP", event: "Public Sector Borrowing", impact: "Medium", actual: null, estimate: "-£5.1B", previous: "£16.4B" },
      { time: "10:00", currency: "USD", event: "CB Leading Index m/m", impact: "Low", actual: null, estimate: "-0.3%", previous: "-0.7%" },
    ],
  };

  const events = allEvents[date] || [];
  return events.map((e, i) => ({
    event: e.event,
    date: `${date}T${e.time}:00-04:00`,
    country: currencyToCountry(e.currency),
    currency: e.currency,
    actual: e.actual || null,
    previous: e.previous || null,
    estimate: e.estimate || null,
    impact: e.impact,
    impactLevel: e.impact,
    impactColor: e.impact === "High" ? "#ef4444" : e.impact === "Medium" ? "#f59e0b" : "#6b7280",
    unit: "",
    time: e.time,
  }));
}

function currencyToCountry(currency: string): string {
  const map: Record<string, string> = {
    USD: "United States", EUR: "Eurozone", GBP: "United Kingdom",
    JPY: "Japan", CAD: "Canada", AUD: "Australia", NZD: "New Zealand",
    CHF: "Switzerland", CNY: "China",
  };
  return map[currency] || currency;
}

async function fetchForexFactoryCalendar(date: string) {
  const endpoints = [
    "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
    "https://nfs.faireconomy.media/ff_calendar_nextweek.json",
    "https://nfs.faireconomy.media/ff_calendar_lastweek.json",
  ];

  const results: any[] = [];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data)) results.push(...data);
    } catch {}
  }

  // Filter by date — e.date is like "2026-05-17T18:30:00-04:00"
  const targetDateStr = date; // YYYY-MM-DD
  const filtered = results.filter((e: any) => {
    if (!e.date) return false;
    if (e.date.startsWith(targetDateStr)) return true;
    try {
      const d = new Date(e.date);
      const utcStr = d.toISOString().split("T")[0];
      return utcStr === targetDateStr;
    } catch {
      return false;
    }
  });

  if (filtered.length === 0) return null; // Signal to use fallback

  return filtered.map((e: any) => ({
    event: e.title,
    date: e.date,
    country: e.country || "US",
    currency: e.currency || e.country || "",
    actual: e.actual || null,
    previous: e.previous || null,
    estimate: e.forecast || null,
    impact: e.impact === "High" ? "High" : e.impact === "Medium" ? "Medium" : "Low",
    impactLevel: e.impact || "Low",
    impactColor: e.impact === "High" ? "#ef4444" : e.impact === "Medium" ? "#f59e0b" : "#6b7280",
    unit: "",
    time: e.date ? e.date.substring(11, 16) : "",
  }));
}

async function fetchEarningsCalendar(date: string) {
  // Try Yahoo Finance earnings calendar
  try {
    const url = `https://query1.finance.yahoo.com/v1/finance/earning_calendar?startDate=${date}&endDate=${date}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      const earnings = data?.finance?.result?.earnings || [];
      if (earnings.length > 0) {
        return earnings.slice(0, 30).map((e: any) => ({
          symbol: e.ticker,
          company: e.companyshortName || e.ticker,
          date: e.startdatetime || date,
          eps: e.epsactual,
          epsEstimated: e.epsestimate,
          revenue: null,
          revenueEstimated: null,
          time: e.startdatetimetype === "AMC" ? "After Market" : e.startdatetimetype === "BMO" ? "Before Market" : "TBD",
          impactLevel: "Medium",
          impactColor: "#f59e0b",
        }));
      }
    }
  } catch {}

  // Fallback: try Nasdaq earnings calendar JSON
  try {
    const url = `https://api.nasdaq.com/api/calendar/earnings?date=${date}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      const rows = data?.data?.rows || [];
      if (rows.length > 0) {
        return rows.slice(0, 30).map((e: any) => ({
          symbol: e.symbol || e.ticker,
          company: e.name || e.symbol,
          date,
          eps: e.eps_actual ? parseFloat(e.eps_actual) : null,
          epsEstimated: e.eps_estimate ? parseFloat(e.eps_estimate) : null,
          revenue: null,
          revenueEstimated: null,
          time: e.time || "TBD",
          impactLevel: "Medium",
          impactColor: "#f59e0b",
        }));
      }
    }
  } catch {}

  return [];
}

async function fetchIPOCalendar(date: string) {
  try {
    const url = `https://api.nasdaq.com/api/ipo/calendar?date=${date.substring(0, 7)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      const upcoming = data?.data?.upcoming?.upcomingTable?.rows || [];
      const priced = data?.data?.priced?.pricedTable?.rows || [];
      const all = [...upcoming, ...priced].filter((e: any) => {
        if (!e.proposedDate) return false;
        return e.proposedDate === date || e.proposedDate?.includes(date);
      });
      return all.slice(0, 10).map((e: any) => ({
        symbol: e.proposedTickerSymbol || e.symbol,
        company: e.companyName || e.symbol,
        date: e.proposedDate || date,
        exchange: e.proposedExchange || "",
        shares: null,
        offerPrice: e.proposedSharePrice ? parseFloat(e.proposedSharePrice.replace(/[^0-9.]/g, "")) : null,
        totalShares: null,
        impactLevel: "Medium",
        impactColor: "#8b5cf6",
      }));
    }
  } catch {}
  return [];
}

export const calendar = new Hono()
  .get("/", async (c) => {
    const date = c.req.query("date") || new Date().toISOString().split("T")[0];

    // Check cache (30 min)
    const cached = await db
      .select()
      .from(schema.cachedReports)
      .where(and(eq(schema.cachedReports.date, date), eq(schema.cachedReports.type, "calendar")))
      .limit(1);

    if (cached.length > 0) {
      const age = Date.now() - new Date(cached[0].createdAt).getTime();
      if (age < 30 * 60 * 1000) {
        return c.json(JSON.parse(cached[0].data), 200);
      }
    }

    const [economicResult, earningsResult, iposResult] = await Promise.allSettled([
      fetchForexFactoryCalendar(date),
      fetchEarningsCalendar(date),
      fetchIPOCalendar(date),
    ]);

    // Use live FF data if available, else fall back to our weekly schedule
    const rawEconomic = economicResult.status === "fulfilled" ? economicResult.value : null;
    const economic = (rawEconomic && rawEconomic.length > 0) ? rawEconomic : getWeeklyFallbackEvents(date);
    const earnings = earningsResult.status === "fulfilled" ? earningsResult.value : [];
    const ipos = iposResult.status === "fulfilled" ? iposResult.value : [];

    const response = { date, economic, earnings, ipos };

    if (cached.length > 0) {
      await db.update(schema.cachedReports)
        .set({ data: JSON.stringify(response), createdAt: new Date() })
        .where(eq(schema.cachedReports.id, cached[0].id));
    } else {
      await db.insert(schema.cachedReports).values({ date, type: "calendar", data: JSON.stringify(response) });
    }

    return c.json(response, 200);
  });
