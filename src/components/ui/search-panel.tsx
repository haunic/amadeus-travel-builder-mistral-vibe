"use client";

import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  Minus,
  Plus,
  Users,
} from "lucide-react";
import type { FormEvent } from "react";
import type { CabinClass, SearchFormState, TripType } from "@/lib/types";
import { LocationCombobox } from "./location-combobox";
import { MagneticButton } from "./magnetic-button";

interface SearchPanelProps {
  form: SearchFormState;
  loading: boolean;
  error: string | null;
  onChange: (patch: Partial<SearchFormState>) => void;
  onSwap: () => void;
  onSubmit: () => void;
}

const cabins: { value: CabinClass; label: string }[] = [
  { value: "ECONOMY", label: "Economy" },
  { value: "PREMIUM_ECONOMY", label: "Premium economy" },
  { value: "BUSINESS", label: "Business" },
  { value: "FIRST", label: "First" },
];

export function SearchPanel({
  form,
  loading,
  error,
  onChange,
  onSwap,
  onSubmit,
}: SearchPanelProps) {
  const travelers = form.adults + form.children;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel relative rounded-[1.75rem] p-4 sm:p-5"
      aria-label="Flight search"
    >
      <div className="specular-line absolute left-[12%] right-[12%] top-0 h-px" />
      <form onSubmit={submit}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-white/[0.08] bg-black/20 p-1" aria-label="Trip type">
            {(["round-trip", "one-way"] as TripType[]).map((tripType) => (
              <button
                key={tripType}
                type="button"
                aria-pressed={form.tripType === tripType}
                onClick={() => onChange({ tripType })}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  form.tripType === tripType
                    ? "bg-sky-300/15 text-sky-100 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.2)]"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                {tripType === "round-trip" ? "Round trip" : "One way"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_10px_#38BDF8]" />
            Global fare network
          </div>
        </div>

        <div className="grid items-end gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <LocationCombobox
            id="origin"
            label="Origin"
            value={form.origin}
            onChange={(origin) => onChange({ origin })}
            placeholder="City, airport, or IATA"
            excludeCode={form.destination?.iataCode}
          />
          <button
            type="button"
            onClick={onSwap}
            aria-label="Swap origin and destination"
            className="icon-button mb-1 hidden lg:inline-flex"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <LocationCombobox
            id="destination"
            label="Destination"
            value={form.destination}
            onChange={(destination) => onChange({ destination })}
            placeholder="Where are you going?"
            excludeCode={form.origin?.iataCode}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 items-end gap-3 md:grid-cols-4 xl:grid-cols-[1fr_1fr_1.05fr_1.15fr_auto]">
          <div>
            <label htmlFor="departure-date" className="label-hud">Departure</label>
            <input
              id="departure-date"
              type="date"
              required
              suppressHydrationWarning
              className="input-hud font-mono text-xs"
              value={form.departureDate}
              onChange={(event) => onChange({ departureDate: event.target.value })}
            />
          </div>
          <div className={form.tripType === "one-way" ? "opacity-35" : ""}>
            <label htmlFor="return-date" className="label-hud">Return</label>
            <input
              id="return-date"
              type="date"
              required={form.tripType === "round-trip"}
              disabled={form.tripType === "one-way"}
              min={form.departureDate || undefined}
              suppressHydrationWarning
              className="input-hud font-mono text-xs"
              value={form.returnDate}
              onChange={(event) => onChange({ returnDate: event.target.value })}
            />
          </div>

          <details className="relative col-span-2 md:col-span-1">
            <summary className="block cursor-pointer list-none">
              <span className="label-hud flex items-center justify-between">
                Travelers
                <ChevronDown className="h-3 w-3" />
              </span>
              <span className="input-hud flex h-[42px] items-center gap-2 py-0">
                <Users className="h-4 w-4 text-sky-300/70" />
                <span className="text-xs">{travelers} traveler{travelers === 1 ? "" : "s"}</span>
              </span>
            </summary>
            <div className="glass-panel absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 min-w-64 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Adults</p>
                  <p className="text-[10px] text-slate-500">Age 12+</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="icon-button h-8 w-8"
                    aria-label="Remove adult"
                    disabled={form.adults <= 1}
                    onClick={() => onChange({ adults: form.adults - 1 })}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-mono text-xs">{form.adults}</span>
                  <button
                    type="button"
                    className="icon-button h-8 w-8"
                    aria-label="Add adult"
                    disabled={travelers >= 9}
                    onClick={() => onChange({ adults: form.adults + 1 })}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Children</p>
                  <p className="text-[10px] text-slate-500">Age 2–11</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="icon-button h-8 w-8"
                    aria-label="Remove child"
                    disabled={form.children <= 0}
                    onClick={() => onChange({ children: form.children - 1 })}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-mono text-xs">{form.children}</span>
                  <button
                    type="button"
                    className="icon-button h-8 w-8"
                    aria-label="Add child"
                    disabled={travelers >= 9 || form.children >= 8}
                    onClick={() => onChange({ children: form.children + 1 })}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="mt-3 border-t border-white/[0.07] pt-3 font-mono text-[9px] text-slate-500">Maximum 9 passengers</p>
            </div>
          </details>

          <div className="col-span-2 md:col-span-1">
            <label htmlFor="cabin-class" className="label-hud">Cabin</label>
            <select
              id="cabin-class"
              className="input-hud h-[42px] py-0 text-xs"
              value={form.cabinClass}
              onChange={(event) => onChange({ cabinClass: event.target.value as CabinClass })}
            >
              {cabins.map((cabin) => <option key={cabin.value} value={cabin.value}>{cabin.label}</option>)}
            </select>
          </div>

          <MagneticButton
            type="submit"
            loading={loading}
            ariaLabel={loading ? "Searching flights" : "Search flights"}
            className="col-span-2 inline-flex h-[46px] items-center justify-center gap-2 overflow-hidden rounded-xl border border-sky-200/30 bg-gradient-to-r from-sky-400 to-indigo-400 px-5 text-sm font-semibold text-[#06101d] shadow-cyan transition hover:brightness-110 disabled:cursor-wait disabled:opacity-70 md:col-span-2 xl:col-span-1"
          >
            <span>{loading ? "Scanning" : "Search flights"}</span>
            {!loading && <ArrowUpRight className="h-4 w-4" />}
          </MagneticButton>
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mt-3 rounded-lg border border-rose-300/15 bg-rose-400/[0.07] px-3 py-2 text-xs text-rose-200"
          >
            {error}
          </motion.p>
        )}
      </form>
    </motion.section>
  );
}
