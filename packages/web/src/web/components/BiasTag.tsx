import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface BiasTagProps {
  bias: "bullish" | "bearish" | "neutral" | string;
  size?: "sm" | "md";
}

export function BiasTag({ bias, size = "sm" }: BiasTagProps) {
  const icon = bias === "bullish" ? TrendingUp : bias === "bearish" ? TrendingDown : Minus;
  const Icon = icon;
  const cls = bias === "bullish" ? "badge-bullish" : bias === "bearish" ? "badge-bearish" : "badge-neutral";
  const label = bias === "bullish" ? "Bullish" : bias === "bearish" ? "Bearish" : "Neutral";
  const iconSize = size === "sm" ? 10 : 12;
  const textSize = size === "sm" ? "text-[10px]" : "text-xs";
  const padding = size === "sm" ? "px-1.5 py-0.5" : "px-2 py-1";

  return (
    <span className={`inline-flex items-center gap-1 rounded ${padding} ${textSize} font-medium ${cls}`}>
      <Icon size={iconSize} />
      {label}
    </span>
  );
}
