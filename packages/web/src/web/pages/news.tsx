import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Filter } from "lucide-react";
import { DatePicker } from "../components/DatePicker";
import { BiasTag } from "../components/BiasTag";
import { Skeleton } from "../components/ui/Skeleton";
import { todayISO, timeAgo } from "../lib/utils";

const CATEGORIES = ["All", "US Stocks", "Forex", "Commodities", "Bonds", "Central Bank", "Geopolitical", "Earnings", "General"];

export default function NewsPage() {
  const [date, setDate] = useState(todayISO());
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeBias, setActiveBias] = useState("All");
  const [source, setSource] = useState("All");

  const { data, isLoading } = useQuery({
    queryKey: ["news", date],
    queryFn: async () => {
      const res = await fetch(`/api/news?date=${date}`);
      return res.json();
    },
  });

  const articles = data?.articles || [];
  const sources = ["All", ...Array.from(new Set(articles.map((a: any) => a.source))) as string[]];

  const filtered = articles.filter((a: any) => {
    if (activeCategory !== "All" && !a.categories.includes(activeCategory)) return false;
    if (activeBias !== "All" && a.impact.bias !== activeBias.toLowerCase()) return false;
    if (source !== "All" && a.source !== source) return false;
    return true;
  });

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#f0f0f0]">News Feed</h1>
          <p className="text-[#555] text-sm mt-0.5">{data?.total || 0} articles · AI-tagged by market impact</p>
        </div>
        <DatePicker value={date} onChange={setDate} />
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={12} className="text-[#444]" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-2.5 py-1 rounded text-xs transition-colors border ${
                activeCategory === cat
                  ? "bg-[#1a1a1a] border-[#2a2a2a] text-[#f0f0f0]"
                  : "bg-transparent border-[#141414] text-[#555] hover:text-[#888] hover:border-[#1f1f1f]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {["All", "Bullish", "Bearish", "Neutral"].map((b) => (
            <button
              key={b}
              onClick={() => setActiveBias(b)}
              className={`px-2.5 py-1 rounded text-xs transition-colors border ${
                activeBias === b
                  ? b === "Bullish" ? "bg-[#22c55e]/10 border-[#22c55e]/30 text-[#22c55e]"
                  : b === "Bearish" ? "bg-[#ef4444]/10 border-[#ef4444]/30 text-[#ef4444]"
                  : "bg-[#1a1a1a] border-[#2a2a2a] text-[#f0f0f0]"
                  : "bg-transparent border-[#141414] text-[#555] hover:text-[#888]"
              }`}
            >
              {b}
            </button>
          ))}
          <span className="text-[#333] text-xs">·</span>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="bg-[#0f0f0f] border border-[#141414] text-[#666] text-xs px-2 py-1 rounded outline-none hover:border-[#1f1f1f]"
          >
            {sources.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Articles */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-[#444]">No articles match your filters</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((article: any) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}

function ArticleCard({ article }: { article: any }) {
  return (
    <a
      href={article.link}
      target="_blank"
      rel="noopener noreferrer"
      className="card card-hover p-4 flex gap-4 group block"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <span
            className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium flex-shrink-0"
            style={{
              background: `${article.sourceColor}15`,
              color: article.sourceColor,
              border: `1px solid ${article.sourceColor}25`,
            }}
          >
            {article.source}
          </span>
          {article.categories.slice(0, 2).map((cat: string) => (
            <span key={cat} className="text-[10px] px-1.5 py-0.5 rounded bg-[#141414] border border-[#1f1f1f] text-[#555]">
              {cat}
            </span>
          ))}
          <span className="text-[10px] text-[#333] ml-auto">{timeAgo(article.pubDate)}</span>
        </div>
        <h3 className="text-sm text-[#ccc] group-hover:text-[#f0f0f0] transition-colors leading-snug mb-2">
          {article.title}
        </h3>
        {article.description && (
          <p className="text-xs text-[#555] line-clamp-2 leading-relaxed">{article.description}</p>
        )}
        <div className="flex items-center gap-3 mt-2">
          <BiasTag bias={article.impact.bias} size="sm" />
          <span className={`text-[10px] font-medium ${
            article.impact.label === "High" ? "text-[#ef4444]" :
            article.impact.label === "Medium" ? "text-[#f59e0b]" :
            "text-[#555]"
          }`}>
            {article.impact.label} Impact
          </span>
          <span className="text-[10px] text-[#333]">Score: {article.impact.score}/10</span>
        </div>
      </div>
      <div className="flex-shrink-0 self-start mt-1">
        <ExternalLink size={13} className="text-[#333] group-hover:text-[#555] transition-colors" />
      </div>
    </a>
  );
}
