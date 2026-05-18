import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, TrendingUp, Building2, Rocket } from "lucide-react";
import { DatePicker } from "../components/DatePicker";
import { Skeleton } from "../components/ui/Skeleton";
import { todayISO, formatPrice } from "../lib/utils";

export default function CalendarPage() {
  const [date, setDate] = useState(todayISO());
  const [tab, setTab] = useState<"economic" | "earnings" | "ipos">("economic");

  const { data, isLoading } = useQuery({
    queryKey: ["calendar", date],
    queryFn: async () => {
      const res = await fetch(`/api/calendar?date=${date}`);
      return res.json();
    },
  });

  const economic = data?.economic || [];
  const earnings = data?.earnings || [];
  const ipos = data?.ipos || [];

  const tabs = [
    { id: "economic", label: "Economic", count: economic.length, icon: CalendarDays },
    { id: "earnings", label: "Earnings", count: earnings.length, icon: TrendingUp },
    { id: "ipos", label: "IPOs", count: ipos.length, icon: Rocket },
  ] as const;

  return (
    <div className="p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#f0f0f0]">Economic Calendar</h1>
          <p className="text-[#555] text-sm mt-0.5">Events, earnings & IPOs</p>
        </div>
        <DatePicker value={date} onChange={setDate} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#141414] pb-0">
        {tabs.map(({ id, label, count, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === id
                ? "border-[#22c55e] text-[#f0f0f0]"
                : "border-transparent text-[#555] hover:text-[#888]"
            }`}
          >
            <Icon size={13} />
            {label}
            {count > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                tab === id ? "bg-[#22c55e]/10 text-[#22c55e]" : "bg-[#141414] text-[#555]"
              }`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : tab === "economic" ? (
        <EconomicEvents events={economic} />
      ) : tab === "earnings" ? (
        <EarningsEvents events={earnings} />
      ) : (
        <IPOEvents events={ipos} />
      )}
    </div>
  );
}

function EconomicEvents({ events }: { events: any[] }) {
  if (events.length === 0) return <EmptyState msg="No economic events found for this date" />;

  const high = events.filter((e) => e.impactLevel === "High");
  const medium = events.filter((e) => e.impactLevel === "Medium");
  const low = events.filter((e) => e.impactLevel === "Low" || !e.impactLevel);

  return (
    <div className="space-y-4">
      {high.length > 0 && <EventGroup title="HIGH IMPACT" events={high} dotColor="#ef4444" />}
      {medium.length > 0 && <EventGroup title="MEDIUM IMPACT" events={medium} dotColor="#f59e0b" />}
      {low.length > 0 && <EventGroup title="LOW IMPACT" events={low} dotColor="#444" />}
    </div>
  );
}

function EventGroup({ title, events, dotColor }: { title: string; events: any[]; dotColor: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2 text-xs font-display tracking-wider text-[#444]">
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: dotColor }} />
        {title}
      </div>
      <div className="space-y-1">
        {events.map((event: any, i: number) => (
          <div key={i} className="card p-4 flex items-center gap-4">
            <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ background: dotColor }} />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-[#ccc] font-medium">{event.event}</div>
              <div className="text-xs text-[#444] mt-0.5">{event.country} · {event.currency}</div>
            </div>
            <div className="flex items-center gap-6 text-right">
              {event.previous && (
                <div>
                  <div className="text-[10px] text-[#444] mb-0.5">PREV</div>
                  <div className="font-mono text-xs text-[#666]">{event.previous}{event.unit}</div>
                </div>
              )}
              {event.estimate && (
                <div>
                  <div className="text-[10px] text-[#444] mb-0.5">EST</div>
                  <div className="font-mono text-xs text-[#888]">{event.estimate}{event.unit}</div>
                </div>
              )}
              {event.actual && (
                <div>
                  <div className="text-[10px] text-[#444] mb-0.5">ACTUAL</div>
                  <div className="font-mono text-xs text-[#22c55e] font-medium">{event.actual}{event.unit}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EarningsEvents({ events }: { events: any[] }) {
  if (events.length === 0) return <EmptyState msg="No earnings reports found for this date" />;

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 text-[10px] text-[#444] font-display px-4 py-1 tracking-wider">
        <span>COMPANY</span>
        <span>TIME</span>
        <span className="text-right">EPS</span>
        <span className="text-right">EPS EST</span>
        <span className="text-right">REVENUE</span>
      </div>
      {events.map((e: any, i: number) => {
        const beat = e.eps && e.epsEstimated ? e.eps > e.epsEstimated : null;
        return (
          <div key={i} className="card p-4 grid grid-cols-5 items-center gap-2">
            <div>
              <div className="font-mono text-sm font-medium text-[#f0f0f0]">{e.symbol}</div>
              <div className="text-xs text-[#444] truncate">{e.company}</div>
            </div>
            <div className="text-xs text-[#555]">{e.time}</div>
            <div className="text-right">
              <span className={`font-mono text-sm font-medium ${beat === true ? "text-[#22c55e]" : beat === false ? "text-[#ef4444]" : "text-[#888]"}`}>
                {e.eps != null ? `$${e.eps.toFixed(2)}` : "—"}
              </span>
            </div>
            <div className="text-right font-mono text-xs text-[#555]">
              {e.epsEstimated != null ? `$${e.epsEstimated.toFixed(2)}` : "—"}
            </div>
            <div className="text-right font-mono text-xs text-[#555]">
              {e.revenue ? `$${(e.revenue / 1e9).toFixed(1)}B` : "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IPOEvents({ events }: { events: any[] }) {
  if (events.length === 0) return <EmptyState msg="No IPOs found for this date" />;

  return (
    <div className="space-y-2">
      {events.map((e: any, i: number) => (
        <div key={i} className="card p-4 flex items-center gap-4">
          <div className="w-8 h-8 rounded bg-[#8b5cf6]/10 border border-[#8b5cf6]/20 flex items-center justify-center flex-shrink-0">
            <Rocket size={14} className="text-[#8b5cf6]" />
          </div>
          <div className="flex-1">
            <div className="font-mono text-sm font-medium text-[#f0f0f0]">{e.symbol}</div>
            <div className="text-xs text-[#555]">{e.company} · {e.exchange}</div>
          </div>
          <div className="text-right">
            <div className="font-mono text-sm text-[#f0f0f0]">{e.offerPrice ? `$${e.offerPrice}` : "—"}</div>
            <div className="text-xs text-[#444]">Offer Price</div>
          </div>
          {e.shares && (
            <div className="text-right">
              <div className="font-mono text-sm text-[#888]">{(e.shares / 1e6).toFixed(1)}M</div>
              <div className="text-xs text-[#444]">Shares</div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ msg }: { msg: string }) {
  return (
    <div className="card p-12 text-center">
      <Building2 size={24} className="text-[#2a2a2a] mx-auto mb-3" />
      <p className="text-[#444] text-sm">{msg}</p>
    </div>
  );
}
