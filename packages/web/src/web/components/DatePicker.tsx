import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { formatDate } from "../lib/utils";

interface DatePickerProps {
  value: string;
  onChange: (date: string) => void;
}

export function DatePicker({ value, onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const go = (days: number) => {
    const d = new Date(value);
    d.setDate(d.getDate() + days);
    onChange(d.toISOString().split("T")[0]);
  };

  const isToday = value === new Date().toISOString().split("T")[0];

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => go(-1)}
        className="w-7 h-7 flex items-center justify-center rounded border border-[#1f1f1f] bg-[#0f0f0f] text-[#888] hover:text-[#f0f0f0] hover:border-[#2a2a2a] transition-colors"
      >
        <ChevronLeft size={14} />
      </button>

      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 h-7 rounded border border-[#1f1f1f] bg-[#0f0f0f] text-[#f0f0f0] hover:border-[#2a2a2a] transition-colors font-display text-sm"
        >
          <Calendar size={12} className="text-[#888]" />
          <span>{formatDate(value)}</span>
          {isToday && <span className="text-[10px] px-1.5 py-0.5 bg-[#22c55e]/10 text-[#22c55e] rounded border border-[#22c55e]/20">TODAY</span>}
        </button>

        {open && (
          <div className="absolute top-9 left-0 z-50 bg-[#0f0f0f] border border-[#1f1f1f] rounded-lg p-2 shadow-2xl">
            <input
              type="date"
              value={value}
              max={new Date().toISOString().split("T")[0]}
              onChange={(e) => { onChange(e.target.value); setOpen(false); }}
              className="bg-transparent text-[#f0f0f0] outline-none text-sm p-1 [color-scheme:dark]"
            />
          </div>
        )}
      </div>

      <button
        onClick={() => go(1)}
        disabled={isToday}
        className="w-7 h-7 flex items-center justify-center rounded border border-[#1f1f1f] bg-[#0f0f0f] text-[#888] hover:text-[#f0f0f0] hover:border-[#2a2a2a] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <ChevronRight size={14} />
      </button>

      {!isToday && (
        <button
          onClick={() => onChange(new Date().toISOString().split("T")[0])}
          className="px-2 h-7 text-xs rounded border border-[#1f1f1f] bg-[#0f0f0f] text-[#888] hover:text-[#f0f0f0] hover:border-[#2a2a2a] transition-colors"
        >
          Today
        </button>
      )}
    </div>
  );
}
