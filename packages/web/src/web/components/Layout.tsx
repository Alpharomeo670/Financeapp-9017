import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ChevronDown,
  ChevronRight,
  Activity,
  BarChart2,
  TrendingUp,
  Users,
  Globe2,
  Thermometer,
  Newspaper,
  CalendarDays,
  FileText,
  LayoutDashboard,
  Briefcase,
  Coins,
  DollarSign,
  Bitcoin,
  Landmark,
} from "lucide-react";

type SidebarSection = {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  items?: { label: string; path: string }[];
  path?: string;
};

const SECTIONS: SidebarSection[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    path: "/",
  },
  {
    id: "scorecard",
    label: "Asset Scorecard",
    icon: BarChart2,
    items: [
      { label: "Indices", path: "/scorecard/indices" },
      { label: "Commodities", path: "/scorecard/commodities" },
      { label: "Forex", path: "/scorecard/forex" },
      { label: "Bonds", path: "/scorecard/bonds" },
      { label: "Crypto", path: "/scorecard/crypto" },
    ],
  },
  {
    id: "cot",
    label: "COT Data",
    icon: Users,
    items: [
      { label: "Commitments of Traders", path: "/cot" },
    ],
  },
  {
    id: "sentiment",
    label: "Crowd Sentiment",
    icon: Activity,
    items: [
      { label: "Fear & Greed", path: "/sentiment/fear-greed" },
      { label: "Market Breadth", path: "/sentiment/breadth" },
    ],
  },
  {
    id: "macro",
    label: "Macro Scanners",
    icon: Globe2,
    items: [
      { label: "USD Scanner", path: "/macro/usd" },
      { label: "Rate Scanner", path: "/macro/rates" },
      { label: "Risk Scanner", path: "/macro/risk" },
    ],
  },
  {
    id: "heatmaps",
    label: "Economic Heatmaps",
    icon: Thermometer,
    items: [
      { label: "Global Overview", path: "/heatmaps" },
    ],
  },
  {
    id: "economic",
    label: "Economic Data",
    icon: Globe2,
    items: [
      { label: "Growth (GDP/PMI)", path: "/economic/growth" },
      { label: "Inflation (CPI/PPI)", path: "/economic/inflation" },
      { label: "Jobs (NFP/Claims)", path: "/economic/jobs" },
      { label: "Consumer (Retail)", path: "/economic/consumer" },
    ],
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: CalendarDays,
    path: "/calendar",
  },
  {
    id: "news",
    label: "News Feed",
    icon: Newspaper,
    path: "/news",
  },
  {
    id: "report",
    label: "Daily Report",
    icon: FileText,
    path: "/report",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(["scorecard", "economic"])
  );

  const toggle = (id: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isActive = (path: string) =>
    path === "/" ? location === "/" : location.startsWith(path);

  const isGroupActive = (section: SidebarSection) =>
    section.items?.some((item) => isActive(item.path)) ?? false;

  return (
    <div className="flex min-h-screen bg-[#080808]">
      {/* Sidebar */}
      <aside className="w-[220px] flex-shrink-0 border-r border-[#141414] flex flex-col overflow-y-auto">
        {/* Logo */}
        <div className="px-4 py-4 border-b border-[#141414] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#22c55e]/10 border border-[#22c55e]/20 flex items-center justify-center">
              <Activity size={13} className="text-[#22c55e]" />
            </div>
            <div>
              <div className="font-display font-700 text-[#f0f0f0] text-sm leading-none tracking-wide">MARKET</div>
              <div className="font-display text-[#555] text-[9px] tracking-widest">INTELLIGENCE</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-2">
          {SECTIONS.map((section) => {
            if (section.path) {
              const active = isActive(section.path);
              return (
                <Link key={section.id} to={section.path}>
                  <div
                    className={`flex items-center gap-2.5 px-4 py-2 text-[13px] transition-colors cursor-pointer ${
                      active
                        ? "text-[#f0f0f0] bg-[#141414] border-l-2 border-l-[#22c55e]"
                        : "text-[#555] hover:text-[#888] hover:bg-[#0f0f0f] border-l-2 border-l-transparent"
                    }`}
                  >
                    <section.icon size={13} className={active ? "text-[#22c55e]" : ""} />
                    <span>{section.label}</span>
                  </div>
                </Link>
              );
            }

            const open = openSections.has(section.id);
            const groupActive = isGroupActive(section);

            return (
              <div key={section.id}>
                <button
                  onClick={() => toggle(section.id)}
                  className={`w-full flex items-center justify-between px-4 py-2 text-[13px] transition-colors cursor-pointer border-l-2 ${
                    groupActive
                      ? "text-[#ccc] border-l-[#22c55e]/40"
                      : "text-[#555] hover:text-[#888] hover:bg-[#0f0f0f] border-l-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <section.icon size={13} className={groupActive ? "text-[#22c55e]/70" : ""} />
                    <span>{section.label}</span>
                  </div>
                  {open ? (
                    <ChevronDown size={11} className="text-[#444]" />
                  ) : (
                    <ChevronRight size={11} className="text-[#333]" />
                  )}
                </button>

                {open && section.items && (
                  <div className="bg-[#0a0a0a] border-l border-[#161616] ml-0">
                    {section.items.map((item) => {
                      const active = isActive(item.path);
                      return (
                        <Link key={item.path} to={item.path}>
                          <div
                            className={`flex items-center gap-2 pl-10 pr-4 py-1.5 text-[12px] transition-colors cursor-pointer ${
                              active
                                ? "text-[#f0f0f0] bg-[#141414] border-l-2 border-l-[#22c55e] -ml-px pl-[38px]"
                                : "text-[#444] hover:text-[#777] hover:bg-[#0f0f0f]"
                            }`}
                          >
                            <span className={`w-1 h-1 rounded-full flex-shrink-0 ${active ? "bg-[#22c55e]" : "bg-[#2a2a2a]"}`} />
                            {item.label}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#141414] flex-shrink-0">
          <div className="text-[10px] text-[#2a2a2a]">Yahoo Finance · ForexFactory · RSS</div>
          <div className="text-[10px] text-[#2a2a2a] mt-0.5">Informational use only</div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-auto">
        {children}
      </main>
    </div>
  );
}
