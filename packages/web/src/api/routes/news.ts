import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";

const RSS_FEEDS = [
  {
    url: "https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines",
    source: "MarketWatch",
    color: "#3b82f6",
  },
  {
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    source: "MarketWatch Top",
    color: "#3b82f6",
  },
  {
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    source: "BBC Business",
    color: "#ef4444",
  },
  {
    url: "https://feeds.reuters.com/reuters/businessNews",
    source: "Reuters Business",
    color: "#f97316",
  },
  {
    url: "https://www.investing.com/rss/news.rss",
    source: "Investing.com",
    color: "#22c55e",
  },
  {
    url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    source: "CNBC",
    color: "#f59e0b",
  },
  {
    url: "https://www.cnbc.com/id/20910258/device/rss/rss.html",
    source: "CNBC Markets",
    color: "#f59e0b",
  },
  {
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10001147",
    source: "CNBC World",
    color: "#f59e0b",
  },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "US Stocks": ["s&p", "nasdaq", "dow", "stock", "equity", "wall street", "nyse", "earnings", "ipo", "shares", "market rally", "sell-off"],
  Forex: ["dollar", "euro", "yen", "pound", "currency", "forex", "fx", "exchange rate", "dxy", "usd", "eur", "gbp", "jpy"],
  Commodities: ["gold", "oil", "crude", "brent", "wti", "silver", "copper", "commodity", "natural gas", "energy"],
  Bonds: ["treasury", "yield", "bond", "fed", "federal reserve", "rate", "interest", "bps", "basis points", "10-year"],
  "Central Bank": ["fed", "federal reserve", "ecb", "boe", "rate hike", "rate cut", "monetary policy", "fomc", "powell", "inflation", "cpi"],
  Geopolitical: ["war", "conflict", "sanction", "geopolitical", "china", "russia", "ukraine", "middle east", "opec", "trade war"],
  Earnings: ["earnings", "revenue", "profit", "eps", "quarterly", "beat", "miss", "guidance", "results"],
};

function categorizeArticle(title: string, description: string): string[] {
  const text = (title + " " + description).toLowerCase();
  const cats: string[] = [];
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => text.includes(kw))) cats.push(cat);
  }
  return cats.length > 0 ? cats : ["General"];
}

function assessImpact(title: string, description: string): { score: number; label: string; bias: "bullish" | "bearish" | "neutral" } {
  const text = (title + " " + description).toLowerCase();
  
  const bullishWords = ["surge", "rally", "gains", "rise", "boost", "strong", "beat", "record", "growth", "recover", "positive", "optimism", "upgrade", "bullish", "higher", "jump", "soar"];
  const bearishWords = ["drop", "fall", "decline", "crash", "plunge", "weak", "miss", "recession", "fear", "risk", "sell-off", "loss", "downgrade", "bearish", "lower", "slump", "concern", "warning"];
  const highImpact = ["fed", "fomc", "cpi", "gdp", "jobs", "nfp", "rate decision", "inflation", "recession", "crash", "crisis", "war", "sanction"];

  let score = 5;
  let bullCount = bullishWords.filter((w) => text.includes(w)).length;
  let bearCount = bearishWords.filter((w) => text.includes(w)).length;
  if (highImpact.some((w) => text.includes(w))) score = Math.min(10, score + 3);

  let bias: "bullish" | "bearish" | "neutral" = "neutral";
  if (bullCount > bearCount) { bias = "bullish"; score = Math.min(10, score + bullCount); }
  else if (bearCount > bullCount) { bias = "bearish"; score = Math.min(10, score + bearCount); }

  score = Math.max(1, Math.min(10, score));
  const label = score >= 8 ? "High" : score >= 5 ? "Medium" : "Low";
  return { score, label, bias };
}

async function parseRSS(feedUrl: string, source: string, color: string) {
  try {
    const res = await fetch(feedUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; MarketIntel/1.0)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    
    const items: any[] = [];
    const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
    
    for (const match of itemMatches) {
      const itemXml = match[1];
      const getTag = (tag: string) => {
        const m = itemXml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>|<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
        return m ? (m[1] || m[2] || "").trim() : "";
      };
      
      const title = getTag("title");
      const link = getTag("link") || itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "";
      const description = getTag("description").replace(/<[^>]+>/g, "").substring(0, 300);
      const pubDate = getTag("pubDate");
      
      if (!title) continue;
      
      const categories = categorizeArticle(title, description);
      const impact = assessImpact(title, description);
      
      items.push({
        id: `${source}-${Buffer.from(title).toString("base64").substring(0, 16)}`,
        title,
        description,
        link,
        pubDate: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
        source,
        sourceColor: color,
        categories,
        impact,
      });
    }
    
    return items.slice(0, 20);
  } catch {
    return [];
  }
}

export const news = new Hono()
  .get("/", async (c) => {
    const date = c.req.query("date") || new Date().toISOString().split("T")[0];
    
    // Check cache
    const cached = await db
      .select()
      .from(schema.cachedReports)
      .where(and(eq(schema.cachedReports.date, date), eq(schema.cachedReports.type, "news")))
      .limit(1);
    
    if (cached.length > 0) {
      const age = Date.now() - new Date(cached[0].createdAt).getTime();
      if (age < 15 * 60 * 1000) {
        return c.json(JSON.parse(cached[0].data), 200);
      }
    }

    const results = await Promise.allSettled(
      RSS_FEEDS.map((f) => parseRSS(f.url, f.source, f.color))
    );
    
    const allArticles = results
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => (r as PromiseFulfilledResult<any[]>).value);

    // Filter by date
    const today = new Date().toISOString().split("T")[0];
    let filtered = allArticles;

    if (date !== today) {
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      nextDate.setHours(0, 0, 0, 0);

      const dateFiltered = allArticles.filter((a) => {
        try {
          const d = new Date(a.pubDate);
          return d >= targetDate && d < nextDate;
        } catch {
          return false;
        }
      });
      if (dateFiltered.length >= 3) filtered = dateFiltered;
    }

    // Deduplicate by similar titles
    const seen = new Set<string>();
    const deduped = filtered.filter((a) => {
      const key = a.title.substring(0, 40).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const sorted = deduped.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
    const response = { articles: sorted.slice(0, 60), total: sorted.length };

    // Cache it
    if (cached.length > 0) {
      await db.update(schema.cachedReports)
        .set({ data: JSON.stringify(response), createdAt: new Date() })
        .where(eq(schema.cachedReports.id, cached[0].id));
    } else {
      await db.insert(schema.cachedReports).values({ date, type: "news", data: JSON.stringify(response) });
    }

    return c.json(response, 200);
  });
