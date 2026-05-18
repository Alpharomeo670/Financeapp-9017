import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, RefreshCw, FileText } from "lucide-react";
import { DatePicker } from "../components/DatePicker";
import { BiasTag } from "../components/BiasTag";
import { Skeleton } from "../components/ui/Skeleton";
import { todayISO, formatDate } from "../lib/utils";

export default function ReportPage() {
  const [date, setDate] = useState(todayISO());
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set([0, 1]));

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["report", date],
    queryFn: async () => {
      const res = await fetch(`/api/report?date=${date}`);
      return res.json();
    },
  });

  const toggleSection = (i: number) => {
    const next = new Set(expandedSections);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setExpandedSections(next);
  };

  return (
    <div className="p-6 space-y-5 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#f0f0f0]">Daily Macro Report</h1>
          <p className="text-[#555] text-sm mt-0.5">Full analysis · supply/demand · institutional flow · risk scenarios</p>
        </div>
        <div className="flex items-center gap-3">
          <DatePicker value={date} onChange={setDate} />
          <button
            onClick={() => refetch()}
            className="w-7 h-7 flex items-center justify-center rounded border border-[#1f1f1f] bg-[#0f0f0f] text-[#555] hover:text-[#888] hover:border-[#2a2a2a] transition-colors"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <ReportSkeleton />
      ) : data ? (
        <>
          {/* Report header */}
          <div className={`card p-5 border-l-2 ${
            data.overallBias === "bullish" ? "border-l-[#22c55e] bg-[#22c55e]/5" :
            data.overallBias === "bearish" ? "border-l-[#ef4444] bg-[#ef4444]/5" :
            "border-l-[#888]"
          }`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#141414] border border-[#1f1f1f] flex items-center justify-center">
                  <FileText size={16} className="text-[#555]" />
                </div>
                <div>
                  <div className="font-display font-bold text-[#f0f0f0]">Daily Market Intelligence Report</div>
                  <div className="text-xs text-[#444]">{formatDate(date)} · {data.sections?.length || 0} sections</div>
                </div>
              </div>
              <BiasTag bias={data.overallBias} size="md" />
            </div>
          </div>

          {/* Sections */}
          <div className="space-y-2">
            {(data.sections || []).map((section: any, i: number) => (
              <ReportSection
                key={i}
                section={section}
                index={i}
                expanded={expandedSections.has(i)}
                onToggle={() => toggleSection(i)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="card p-8 text-center text-[#444]">
          <FileText size={24} className="mx-auto mb-3 text-[#2a2a2a]" />
          <p>No report available for this date</p>
        </div>
      )}
    </div>
  );
}

const SECTION_ICONS: Record<string, any> = {
  "Executive Summary": FileText,
  "Macro Environment": TrendingUp,
  "US Equities": TrendingUp,
  "Commodities": TrendingUp,
  "Forex & Dollar": TrendingUp,
  "Fixed Income & Rates": TrendingDown,
  "Key Events & Catalysts": TrendingUp,
  "Institutional Capital Flow": TrendingUp,
  "Supply & Demand Dynamics": TrendingUp,
  "Risk Scenarios": TrendingDown,
  "Trading Outlook": TrendingUp,
};

function ReportSection({ section, index, expanded, onToggle }: {
  section: any;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="card overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-[#111] transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="w-5 h-5 rounded flex items-center justify-center bg-[#141414] border border-[#1f1f1f] text-[#444] text-[10px] font-mono">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="font-display font-medium text-sm text-[#ccc]">{section.title}</span>
        </div>
        {expanded ? <ChevronUp size={14} className="text-[#444]" /> : <ChevronDown size={14} className="text-[#444]" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 pt-0 border-t border-[#141414]">
          <div className="pt-4 text-sm text-[#888] leading-relaxed whitespace-pre-line">
            <MarkdownContent content={section.content} />
          </div>
        </div>
      )}
    </div>
  );
}

function MarkdownContent({ content }: { content: string }) {
  // Simple markdown renderer
  const lines = content.split("\n");
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        if (line.startsWith("**") && line.endsWith("**")) {
          return <p key={i} className="font-semibold text-[#ccc]">{line.replace(/\*\*/g, "")}</p>;
        }
        if (line.startsWith("- ")) {
          return (
            <div key={i} className="flex items-start gap-2">
              <span className="w-1 h-1 rounded-full bg-[#555] flex-shrink-0 mt-2" />
              <span className="text-[#888]">{line.substring(2).replace(/\*\*(.*?)\*\*/g, (_, m) => m)}</span>
            </div>
          );
        }
        if (line.trim() === "") return <div key={i} className="h-1" />;
        return (
          <p key={i} className="text-[#888]" dangerouslySetInnerHTML={{
            __html: line.replace(/\*\*(.*?)\*\*/g, '<span class="text-[#ccc] font-medium">$1</span>')
          }} />
        );
      })}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-20" />
      {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14" />)}
    </div>
  );
}
