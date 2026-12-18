"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { formatPrice } from "@/lib/format";
import type { FlightFilters, StopsFilter, TimeWindow } from "@/lib/types";

interface FiltersPanelProps {
  filters: FlightFilters;
  airlines: { code: string; name: string }[];
  priceBounds: { min: number; max: number };
  currency: string;
  resultCount: number;
  onChange: (filters: FlightFilters) => void;
  onReset: () => void;
}

const stopOptions: { value: StopsFilter; label: string }[] = [
  { value: "all", label: "Any" },
  { value: "direct", label: "Direct" },
  { value: "one", label: "1 stop" },
  { value: "two-plus", label: "2+ stops" },
];

const timeOptions: { value: TimeWindow; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "early", label: "00:00–06:00" },
  { value: "morning", label: "06:00–12:00" },
  { value: "afternoon", label: "12:00–18:00" },
  { value: "evening", label: "18:00–24:00" },
];

export function FiltersPanel({
  filters,
  airlines,
  priceBounds,
  currency,
  resultCount,
  onChange,
  onReset,
}: FiltersPanelProps) {
  return (
    <aside className="glass-panel-subtle rounded-2xl p-4" aria-label="Flight filters">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-sky-300" />
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">Filters</h3>
          <span className="font-mono text-[9px] text-slate-600">{resultCount}</span>
        </div>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-[10px] text-slate-500 transition hover:text-sky-200">
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <span className="label-hud">Stops</span>
          <div className="flex flex-wrap gap-1.5">
            {stopOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filters.stops === option.value}
                onClick={() => onChange({ ...filters, stops: option.value })}
                className={`rounded-lg border px-2.5 py-1.5 text-[10px] transition ${
                  filters.stops === option.value
                    ? "border-sky-300/30 bg-sky-300/10 text-sky-100"
                    : "border-white/[0.07] text-slate-500 hover:text-slate-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="label-hud">Price range</span>
            <span className="font-mono text-[9px] text-slate-500">
              {formatPrice(filters.minPrice, currency)} – {formatPrice(filters.maxPrice, currency)}
            </span>
          </div>
          <div className="space-y-2 pt-1">
            <input
              type="range"
              aria-label="Minimum price"
              className="range-hud block"
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={filters.minPrice}
              onChange={(event) => onChange({
                ...filters,
                minPrice: Math.min(Number(event.target.value), filters.maxPrice - 1),
              })}
            />
            <input
              type="range"
              aria-label="Maximum price"
              className="range-hud block"
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={filters.maxPrice}
              onChange={(event) => onChange({
                ...filters,
                maxPrice: Math.max(Number(event.target.value), filters.minPrice + 1),
              })}
            />
          </div>
        </div>

        <div>
          <label htmlFor="departure-window" className="label-hud">Departure window</label>
          <select
            id="departure-window"
            className="input-hud py-2 text-[11px]"
            value={filters.departureWindow}
            onChange={(event) => onChange({ ...filters, departureWindow: event.target.value as TimeWindow })}
          >
            {timeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="arrival-window" className="label-hud">Arrival window</label>
          <select
            id="arrival-window"
            className="input-hud py-2 text-[11px]"
            value={filters.arrivalWindow}
            onChange={(event) => onChange({ ...filters, arrivalWindow: event.target.value as TimeWindow })}
          >
            {timeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
      </div>

      {airlines.length > 1 && (
        <div className="mt-4 border-t border-white/[0.06] pt-4">
          <span className="label-hud">Airlines</span>
          <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto pr-1">
            {airlines.map((airline) => {
              const checked = filters.airlines.includes(airline.code);
              return (
                <label key={airline.code} className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[10px] transition ${checked ? "border-indigo-300/30 bg-indigo-300/10 text-indigo-100" : "border-white/[0.07] text-slate-500 hover:text-slate-200"}`}>
                  <input
                    type="checkbox"
                    className="h-3 w-3 accent-sky-400"
                    checked={checked}
                    onChange={() => onChange({
                      ...filters,
                      airlines: checked
                        ? filters.airlines.filter((code) => code !== airline.code)
                        : [...filters.airlines, airline.code],
                    })}
                  />
                  <span className="font-mono">{airline.code}</span> {airline.name}
                </label>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
