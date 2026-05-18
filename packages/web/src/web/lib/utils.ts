export function formatPrice(price: number | null | undefined, decimals = 2): string {
  if (price === null || price === undefined) return "—";
  return price.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatPct(pct: number | null | undefined): string {
  if (pct === null || pct === undefined) return "—";
  return `${pct > 0 ? "+" : ""}${pct.toFixed(2)}%`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return Math.floor(hours / 24) + "d ago";
}

export function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

export function biasColor(bias: string): string {
  if (bias === "bullish") return "#22c55e";
  if (bias === "bearish") return "#ef4444";
  return "#888888";
}

export function biasLabel(bias: string): string {
  if (bias === "bullish") return "Bullish";
  if (bias === "bearish") return "Bearish";
  return "Neutral";
}

export function impactColor(level: string): string {
  if (level === "High") return "#ef4444";
  if (level === "Medium") return "#f59e0b";
  return "#6b7280";
}
