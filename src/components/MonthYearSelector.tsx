import React from 'react';
import { Calendar, ChevronDown, Clock, Filter } from 'lucide-react';
import { MONTH_OPTIONS, YEAR_OPTIONS, getPeriodLabel } from '../utils/calculations';

export interface MonthYearSelectorProps {
  selectedMonth: string; // 'ALL' or '01' to '12'
  selectedYear: number;
  onChangeMonth?: (month: string) => void;
  onSelectMonth?: (month: string) => void;
  onChangeYear?: (year: number) => void;
  onSelectYear?: (year: number) => void;
  label?: string;
  badgeText?: string;
  subtitle?: string;
  className?: string;
  showPresets?: boolean;
}

export const MonthYearSelector: React.FC<MonthYearSelectorProps> = ({
  selectedMonth,
  selectedYear,
  onChangeMonth,
  onSelectMonth,
  onChangeYear,
  onSelectYear,
  label = 'Period:',
  badgeText,
  subtitle,
  className = '',
  showPresets = true,
}) => {
  const periodLabel = getPeriodLabel(selectedMonth, selectedYear);

  const handleMonthChange = (month: string) => {
    if (onSelectMonth) onSelectMonth(month);
    if (onChangeMonth) onChangeMonth(month);
  };

  const handleYearChange = (year: number) => {
    if (onSelectYear) onSelectYear(year);
    if (onChangeYear) onChangeYear(year);
  };

  return (
    <div
      className={`bg-[#0c1322] border border-[#1e293b] rounded-xl p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-inner ${className}`}
    >
      {/* Left side: Label, Icon, and Active Period Indicator */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
          <Calendar className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
            <span>{label}</span>
            {badgeText && (
              <span className="text-[9px] bg-emerald-500/15 text-emerald-300 font-bold px-1.5 py-0.2 rounded border border-emerald-500/30">
                {badgeText}
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-slate-100 font-mono flex items-center gap-1.5">
            <span className="text-cyan-300">{periodLabel}</span>
            <span className="text-slate-500 text-[10px]">· Active Filter</span>
          </div>
          {subtitle && (
            <div className="text-[10px] text-slate-400 mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Right side: Month dropdown, Year dropdown, and Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Month Selector */}
        <div className="relative">
          <select
            value={selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="appearance-none bg-[#162238] hover:bg-[#1a2942] text-slate-100 text-xs font-medium pl-3 pr-7 py-1.5 rounded-lg border border-[#1e293b] hover:border-cyan-500/50 focus:outline-none focus:border-cyan-500 transition-colors cursor-pointer"
            title="Select Accounting Month"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value} className="bg-[#111a2e] text-slate-100">
                {m.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
        </div>

        {/* Year Selector */}
        <div className="relative">
          <select
            value={selectedYear}
            onChange={(e) => handleYearChange(parseInt(e.target.value, 10))}
            className="appearance-none bg-[#162238] hover:bg-[#1a2942] text-slate-100 text-xs font-medium pl-3 pr-7 py-1.5 rounded-lg border border-[#1e293b] hover:border-cyan-500/50 focus:outline-none focus:border-cyan-500 transition-colors cursor-pointer"
            title="Select Accounting Year"
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y} className="bg-[#111a2e] text-slate-100">
                {y}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
        </div>

        {/* Quick Presets */}
        {showPresets && (
          <div className="hidden sm:flex items-center gap-1 border-l border-[#1e293b] pl-2">
            <button
              type="button"
              onClick={() => {
                handleMonthChange('11');
                handleYearChange(2026);
              }}
              className={`px-2 py-1 text-[10px] font-mono rounded transition-colors ${
                selectedMonth === '11' && selectedYear === 2026
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                  : 'bg-[#111a2e] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
              }`}
              title="Quick switch to current month (Nov 2026)"
            >
              Nov '26
            </button>
            <button
              type="button"
              onClick={() => {
                handleMonthChange('10');
                handleYearChange(2026);
              }}
              className={`px-2 py-1 text-[10px] font-mono rounded transition-colors ${
                selectedMonth === '10' && selectedYear === 2026
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                  : 'bg-[#111a2e] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
              }`}
              title="Quick switch to previous month (Oct 2026)"
            >
              Oct '26
            </button>
            <button
              type="button"
              onClick={() => {
                handleMonthChange('ALL');
                handleYearChange(2026);
              }}
              className={`px-2 py-1 text-[10px] font-mono rounded transition-colors ${
                selectedMonth === 'ALL' && selectedYear === 2026
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40'
                  : 'bg-[#111a2e] text-slate-400 hover:text-slate-200 border border-[#1e293b]'
              }`}
              title="View aggregated full year 2026"
            >
              All '26
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
