# Market Intel — Design System

## Inspiration
FEY app aesthetic: pure black, minimal, data-dense, premium feel.

## Colors
- Background: `#080808`
- Surface: `#0f0f0f`
- Surface elevated: `#161616`
- Border: `#1f1f1f`
- Border subtle: `#141414`
- Text primary: `#f0f0f0`
- Text secondary: `#888`
- Text muted: `#444`
- Bullish green: `#22c55e`
- Bearish red: `#ef4444`
- Neutral blue: `#3b82f6`
- Warning amber: `#f59e0b`
- Gold accent: `#d4a847`

## Asset Class Colors
- S&P 500 / US Stocks: `#3b82f6`
- Nasdaq: `#8b5cf6`
- Dow: `#06b6d4`
- Gold: `#d4a847`
- Oil: `#f97316`
- Forex / DXY: `#10b981`
- Bonds: `#6366f1`

## Typography
- Display font: Syne (700, 800)
- Body font: Inter (400, 500, 600)
- Monospace: JetBrains Mono (for numbers, prices)
- Base size: 14px
- Generous line height: 1.6

## Spacing & Layout
- Max content width: 1400px
- Sidebar width: 240px
- Card padding: 20px 24px
- Grid gap: 16px
- Border radius: 8px (cards), 6px (tags), 4px (badges)

## Components
- Cards: `bg-[#0f0f0f] border border-[#1f1f1f]` — no heavy shadows, thin borders
- Tags: small pill with colored dot — asset class indicator
- Sentiment bar: horizontal bar split green/red/grey
- Price cells: monospace, color-coded delta
- Skeleton loaders for all async content

## Anti-patterns to avoid
- No white backgrounds
- No rounded-2xl or heavy radii
- No gradient purple 
- No bright backgrounds or glowing cards
- No emoji in UI
