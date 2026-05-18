import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";

async function generateMacroReport(date: string, marketData: any, newsData: any, calendarData: any) {
  // Build a comprehensive report from all data sources
  const assets = marketData?.assets || [];
  const fearGreed = marketData?.fearGreed;
  const articles = (newsData?.articles || []).slice(0, 10);
  const economic = calendarData?.economic || [];
  const earnings = calendarData?.earnings || [];
  
  const bullishAssets = assets.filter((a: any) => a.bias === "bullish").map((a: any) => a.name);
  const bearishAssets = assets.filter((a: any) => a.bias === "bearish").map((a: any) => a.name);
  const overallBias = marketData?.overallBias || "neutral";
  
  const topHeadlines = articles.slice(0, 5).map((a: any) => `- ${a.title} (${a.source})`).join("\n");
  const highImpactEvents = economic.filter((e: any) => e.impactLevel === "High").map((e: any) => e.event).join(", ") || "None";
  const topEarnings = earnings.slice(0, 5).map((e: any) => e.symbol).join(", ") || "None";
  
  const sentimentScore = fearGreed ? fearGreed.value : 50;
  const sentimentLabel = fearGreed ? fearGreed.label : "Neutral";

  const report = {
    date,
    generatedAt: new Date().toISOString(),
    overallBias,
    sections: [
      {
        title: "Executive Summary",
        content: `Markets on ${date} present a ${overallBias.toUpperCase()} overall bias. ${bullishAssets.length > 0 ? `Key strength: ${bullishAssets.slice(0, 3).join(", ")}.` : ""} ${bearishAssets.length > 0 ? `Under pressure: ${bearishAssets.slice(0, 3).join(", ")}.` : ""} Fear & Greed Index registers ${sentimentScore} — ${sentimentLabel}. ${economic.length > 0 ? `${economic.length} economic events scheduled today.` : "Light economic calendar."} ${earnings.length > 0 ? `${earnings.length} companies reporting earnings.` : ""}`,
      },
      {
        title: "Macro Environment",
        content: `The broader macro backdrop reflects ${sentimentScore > 60 ? "a risk-on environment with investors showing appetite for equities and growth assets. Dollar may face headwinds as capital flows into risk." : sentimentScore < 40 ? "risk-off conditions. Investors are rotating to safe havens — gold, bonds, and the dollar may benefit. Equity volatility elevated." : "mixed conditions with no clear directional conviction. Watch key data releases for the next leg."}\n\nFed policy remains the central anchor for all asset classes. Rate expectations directly influence bond yields, dollar strength, equity multiples, and gold prices. Any shift in Fed language carries outsized market impact.\n\nGlobal growth divergence continues — US data has remained relatively resilient while Europe and China face structural headwinds, creating opportunities in relative value trades across forex and equities.`,
      },
      {
        title: "US Equities",
        content: generateEquitySection(assets, overallBias),
      },
      {
        title: "Commodities",
        content: generateCommoditySection(assets),
      },
      {
        title: "Forex & Dollar",
        content: generateForexSection(assets),
      },
      {
        title: "Fixed Income & Rates",
        content: generateBondsSection(assets),
      },
      {
        title: "Key Events & Catalysts",
        content: `**High-Impact Economic Events:** ${highImpactEvents}\n\n**Earnings in Focus:** ${topEarnings}\n\n**Top Headlines:**\n${topHeadlines}\n\nWatch: Any Fed speaker comments, geopolitical developments, and commodity supply chain updates could shift sentiment intraday.`,
      },
      {
        title: "Institutional Capital Flow",
        content: generateFlowSection(assets, fearGreed),
      },
      {
        title: "Supply & Demand Dynamics",
        content: generateSupplyDemandSection(assets),
      },
      {
        title: "Risk Scenarios",
        content: `**Bull Scenario:** ${overallBias === "bullish" ? "Momentum continues as earnings beat estimates, Fed signals rate cuts, and geopolitical tensions ease. S&P could retest resistance levels. Gold and bonds may underperform as risk appetite rises." : "Surprise positive catalyst — better-than-expected data, Fed dovish pivot, or geopolitical resolution — triggers sharp short squeeze and relief rally."}\n\n**Bear Scenario:** ${overallBias === "bearish" ? "Selling pressure accelerates as technical support breaks, earnings disappoint, and credit spreads widen. Safe havens (gold, yen, bonds) outperform." : "Unexpected negative shock — hot inflation print, Fed hawkish surprise, geopolitical escalation, or credit event — triggers risk-off cascade."}\n\n**Base Case:** Markets trade within established ranges, digesting recent moves before the next directional catalyst. Volatility remains elevated around key data releases.`,
      },
      {
        title: "Trading Outlook",
        content: `**Conviction Trades:**\n${bullishAssets.length > 0 ? `- LONG bias: ${bullishAssets.join(", ")} — momentum and technical structure favor bulls.` : ""}\n${bearishAssets.length > 0 ? `- CAUTIOUS/SHORT bias: ${bearishAssets.join(", ")} — risk/reward favors downside.` : ""}\n\n**Key Levels to Watch:** Monitor moving averages (SMA20/50), recent swing highs/lows, and psychological round numbers for potential support/resistance.\n\n**Risk Management:** Position sizing should reflect current volatility regime. Avoid over-concentration in correlated assets. Use stop-losses especially ahead of high-impact data releases.\n\n**Timeframe:** This analysis covers the 1-5 day trading horizon. Multi-week positioning should factor in longer-term macro cycle and Fed policy path.`,
      },
    ],
  };

  return report;
}

function generateEquitySection(assets: any[], bias: string) {
  const sp = assets.find((a: any) => a.symbol === "^GSPC");
  const nq = assets.find((a: any) => a.symbol === "^IXIC");
  const dj = assets.find((a: any) => a.symbol === "^DJI");
  
  const spText = sp?.quote ? `S&P 500 ${sp.bias === "bullish" ? "gains" : sp.bias === "bearish" ? "falls" : "holds"} at ${sp.quote.price?.toFixed(2)} (${sp.quote.changePct > 0 ? "+" : ""}${sp.quote.changePct?.toFixed(2)}%).` : "S&P 500 data unavailable.";
  const nqText = nq?.quote ? `Nasdaq ${nq.bias === "bullish" ? "outperforms" : nq.bias === "bearish" ? "underperforms" : "tracks"} at ${nq.quote.price?.toFixed(2)} (${nq.quote.changePct > 0 ? "+" : ""}${nq.quote.changePct?.toFixed(2)}%).` : "";
  
  return `${spText} ${nqText}\n\nUS equities reflect ${bias} macro sentiment. Breadth and volume confirm ${bias === "bullish" ? "institutional participation on the buy side. Sector rotation favoring cyclicals and growth." : bias === "bearish" ? "distribution with sellers in control. Defensive sectors and cash preferred." : "indecision — mixed breadth with no clear sector leadership."}\n\nEarnings quality remains the key differentiator. Companies with pricing power, strong cash flows, and AI exposure continue to outperform. Watch for guidance revisions which carry more weight than beat/miss on historical numbers.\n\nTechnical structure: Market is ${bias === "bullish" ? "holding above key moving averages, suggesting trend continuation. Dips remain buyable." : bias === "bearish" ? "breaking below key support levels. Rally attempts face resistance. Sellers in control." : "consolidating in a range. Breakout direction will determine next significant move."}`;
}

function generateCommoditySection(assets: any[]) {
  const gold = assets.find((a: any) => a.symbol === "GC=F");
  const oil = assets.find((a: any) => a.symbol === "CL=F");
  const silver = assets.find((a: any) => a.symbol === "SI=F");
  const ng = assets.find((a: any) => a.symbol === "NG=F");
  
  const goldText = gold?.quote ? `Gold trades at $${gold.quote.price?.toFixed(2)}, ${gold.bias === "bullish" ? "benefiting from safe-haven demand and dollar softness" : gold.bias === "bearish" ? "under pressure from a stronger dollar and risk-on mood" : "consolidating near key levels"}. ${gold.quote.changePct > 0 ? "+" : ""}${gold.quote.changePct?.toFixed(2)}% on the session.` : "";
  const oilText = oil?.quote ? `WTI Crude at $${oil.quote.price?.toFixed(2)}, ${oil.bias === "bullish" ? "supported by OPEC+ discipline and demand recovery" : oil.bias === "bearish" ? "facing headwinds from demand concerns and rising US production" : "range-bound as supply/demand balance"}. ${oil.quote.changePct > 0 ? "+" : ""}${oil.quote.changePct?.toFixed(2)}%.` : "";
  
  return `${goldText}\n\n${oilText}\n\nCommodities are at the intersection of macro forces: dollar direction, global growth, and geopolitical risk. Gold serves as the primary macro hedge and tends to diverge from equities during stress events. Oil remains politically sensitive — OPEC+ decisions and Middle East developments can create sharp intraday moves.\n\nIndustrial metals broadly track Chinese economic activity. Watch PMI data and stimulus signals from Beijing as lead indicators for base metals demand.`;
}

function generateForexSection(assets: any[]) {
  const dxy = assets.find((a: any) => a.symbol === "DX-Y.NYB");
  const eurusd = assets.find((a: any) => a.symbol === "EURUSD=X");
  const gbpusd = assets.find((a: any) => a.symbol === "GBPUSD=X");
  const usdjpy = assets.find((a: any) => a.symbol === "JPY=X");
  
  const dxyText = dxy?.quote ? `DXY at ${dxy.quote.price?.toFixed(3)}, ${dxy.bias === "bullish" ? "strengthening — headwind for commodities and EM assets" : dxy.bias === "bearish" ? "weakening — tailwind for gold, oil, and emerging markets" : "stable"}. ${dxy.quote.changePct > 0 ? "+" : ""}${dxy.quote.changePct?.toFixed(2)}%.` : "";
  const eurText = eurusd?.quote ? `EUR/USD at ${eurusd.quote.price?.toFixed(4)}, ${eurusd.bias === "bullish" ? "euro gaining on ECB-Fed divergence" : eurusd.bias === "bearish" ? "euro under pressure, EU growth concerns" : "range-bound"}. ${eurusd.quote.changePct > 0 ? "+" : ""}${eurusd.quote.changePct?.toFixed(2)}%.` : "";
  
  return `${dxyText}\n\n${eurText}\n\nForex markets are the first mover on macro shifts — currency pairs reprice rate differentials in real time. The US rate advantage has been the dominant driver of dollar strength, but as the cycle matures, divergence between central banks creates opportunities.\n\nJPY remains a key safe-haven and carry trade barometer. BoJ policy normalization is the key wildcard — any yield curve control adjustment triggers major JPY moves. USDJPY above 150 historically triggers verbal intervention concerns.`;
}

function generateBondsSection(assets: any[]) {
  const tnx = assets.find((a: any) => a.symbol === "^TNX");
  const yieldText = tnx?.quote ? `10-Year Treasury yield at ${tnx.quote.price?.toFixed(3)}%, ${tnx.bias === "bullish" ? "rising — signals expectations of persistent inflation or continued Fed hawkishness. Negative for growth equities and gold." : tnx.bias === "bearish" ? "declining — suggests flight to safety or dovish Fed expectations. Supportive for growth equities and gold." : "stable — market in wait-and-see mode on rates."}` : "";
  
  return `${yieldText}\n\nThe yield curve remains the most important macro signal. An inverted curve (2Y > 10Y) has historically preceded recessions with a 12-18 month lag. The current shape reflects market expectations for eventual Fed cuts but persistent near-term policy tightness.\n\nCredit spreads deserve close attention — high-yield spread widening signals rising credit stress and often precedes broader market weakness. Investment-grade and high-yield bond ETFs (LQD, HYG) are useful real-time gauges.\n\nReal yields (TIPS) are the most direct competition for gold. As real yields rise, gold faces headwinds; as they decline, gold benefits.`;
}

function generateFlowSection(assets: any[], fearGreed: any) {
  const fgValue = fearGreed?.value || 50;
  const regime = fgValue > 65 ? "Greed" : fgValue < 35 ? "Fear" : "Neutral";
  
  return `**Sentiment Regime: ${regime} (${fgValue}/100)**\n\nInstitutional positioning reflects ${fgValue > 65 ? "elevated risk appetite. Large funds have been adding equity exposure. Short interest remains low. Momentum strategies are long. Contrarian risk building." : fgValue < 35 ? "defensive posturing. Institutions have cut equity exposure, added bonds and cash. Short interest elevated. Value and quality factors in favor. Potential setup for contrarian longs." : "balanced positioning with no extreme readings. Institutional flow is two-way and indecisive."}\n\n**Options Market:** The CBOE VIX (Volatility Index) serves as the best real-time gauge of institutional fear. VIX below 15 = complacency, above 25 = elevated fear, above 30 = capitulation potential.\n\n**COT Data (Futures Positioning):** Track Commitment of Traders reports for positioning extremes. When speculators are at extreme longs/shorts, mean reversion setups are higher probability. Key to watch: Gold, Oil, EUR/USD, and S&P futures.\n\n**Dark Pool & Block Trades:** Unusual options activity and large block trades in equity markets often precede significant directional moves. Monitor for abnormal call/put buying ratios in key ETFs (SPY, QQQ, GLD, USO).`;
}

function generateSupplyDemandSection(assets: any[]) {
  return `**Equity Supply/Demand:**\nCorporate buybacks remain the largest source of equity demand — S&P 500 companies authorize hundreds of billions annually. Window blackouts (pre-earnings) temporarily remove this support. Share issuance (SPACs, follow-ons) adds supply pressure.\n\n**Oil Supply/Demand:**\nOPEC+ production decisions are the dominant supply lever. US shale production has made the US a top producer — watch weekly EIA inventory data (Wednesdays) and Baker Hughes rig count (Fridays) for supply signals. IEA/OPEC monthly oil market reports set the demand narrative.\n\n**Gold Supply/Demand:**\nCentral bank gold buying has been at record highs — a structural demand driver. Mine production is relatively inelastic short-term. ETF flows (GLD, IAU) are the marginal price driver — watch holdings data daily.\n\n**Bond Supply/Demand:**\nUS Treasury issuance has expanded significantly due to fiscal deficits. Large auction weeks (T-bill, note, bond) can temporarily pressure yields higher if demand is weak. Fed QT (quantitative tightening) is reducing demand — watch for any pivot signals.\n\n**Forex Supply/Demand:**\nCurrent account balances, capital flows, and rate differentials drive long-term FX supply/demand. Short-term flows dominated by speculators and hedgers in the futures market.`;
}

export const report = new Hono()
  .get("/", async (c) => {
    const date = c.req.query("date") || new Date().toISOString().split("T")[0];

    const cached = await db
      .select()
      .from(schema.cachedReports)
      .where(and(eq(schema.cachedReports.date, date), eq(schema.cachedReports.type, "report")))
      .limit(1);

    if (cached.length > 0) {
      const age = Date.now() - new Date(cached[0].createdAt).getTime();
      if (age < 30 * 60 * 1000) {
        return c.json(JSON.parse(cached[0].data), 200);
      }
    }

    // Fetch all underlying data
    const baseUrl = `http://localhost:${process.env.PORT || 4200}`;
    const [marketRes, newsRes, calendarRes] = await Promise.allSettled([
      fetch(`${baseUrl}/api/market/summary?date=${date}`).then((r) => r.json()),
      fetch(`${baseUrl}/api/news?date=${date}`).then((r) => r.json()),
      fetch(`${baseUrl}/api/calendar?date=${date}`).then((r) => r.json()),
    ]);

    const marketData = marketRes.status === "fulfilled" ? marketRes.value : {};
    const newsData = newsRes.status === "fulfilled" ? newsRes.value : {};
    const calendarData = calendarRes.status === "fulfilled" ? calendarRes.value : {};

    const reportData = await generateMacroReport(date, marketData, newsData, calendarData);

    if (cached.length > 0) {
      await db.update(schema.cachedReports)
        .set({ data: JSON.stringify(reportData), createdAt: new Date() })
        .where(eq(schema.cachedReports.id, cached[0].id));
    } else {
      await db.insert(schema.cachedReports).values({ date, type: "report", data: JSON.stringify(reportData) });
    }

    return c.json(reportData, 200);
  });
