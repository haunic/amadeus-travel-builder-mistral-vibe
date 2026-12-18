"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plane, SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { formatDuration, formatPrice, getOfferAirlines, getOfferDuration } from "@/lib/format";
import { filterAndSortOffers } from "@/lib/flight-filters";
import type { DataSource, FlightFilters, FlightOffer, SortMode } from "@/lib/types";
import { FiltersPanel } from "./filters-panel";
import { FlightCard } from "./flight-card";

interface ResultsPanelProps {
  offers: FlightOffer[];
  source: DataSource;
  hoveredOfferId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (offer: FlightOffer) => void;
}

const sourceLabels: Record<DataSource, string> = {
  "travel-builder": "Travel Builder live",
  "self-service": "Amadeus live",
  mock: "Demo data",
};

function getPriceBounds(offers: FlightOffer[]) {
  if (offers.length === 0) {
    return { min: 0, max: 1 };
  }
  const prices = offers.map((offer) => offer.price.total);
  const min = Math.floor(Math.min(...prices));
  const max = Math.ceil(Math.max(...prices));
  return { min, max: Math.max(min + 1, max) };
}

function defaultFilters(offers: FlightOffer[]): FlightFilters {
  const bounds = getPriceBounds(offers);
  return {
    stops: "all",
    airlines: [],
    minPrice: bounds.min,
    maxPrice: bounds.max,
    departureWindow: "any",
    arrivalWindow: "any",
  };
}

export function ResultsPanel({
  offers,
  source,
  hoveredOfferId,
  onHover,
  onSelect,
}: ResultsPanelProps) {
  const [sort, setSort] = useState<SortMode>("best");
  const [filters, setFilters] = useState<FlightFilters>(() => defaultFilters(offers));
  const priceBounds = useMemo(() => getPriceBounds(offers), [offers]);
  const currency = offers[0]?.price.currency ?? "USD";
  const airlines = useMemo(() => {
    const names = new Map<string, string>();
    offers.forEach((offer) => {
      offer.itineraries.forEach((itinerary) => {
        itinerary.segments.forEach((segment) => {
          names.set(segment.marketingAirline, segment.marketingAirlineName);
        });
      });
      getOfferAirlines(offer).forEach((code) => {
        if (!names.has(code)) {
          names.set(code, offer.airlineName);
        }
      });
    });
    return Array.from(names, ([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [offers]);
  const visibleOffers = useMemo(
    () => filterAndSortOffers(offers, filters, sort),
    [filters, offers, sort],
  );
  const cheapest = Math.min(...offers.map((offer) => offer.price.total));
  const fastest = Math.min(...offers.map(getOfferDuration));

  const tabs: { id: SortMode; label: string; preview: string }[] = [
    { id: "best", label: "Best", preview: "Balanced" },
    { id: "cheapest", label: "Cheapest", preview: formatPrice(cheapest, currency) },
    { id: "fastest", label: "Fastest", preview: formatDuration(fastest) },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel overflow-hidden rounded-[1.75rem]"
      aria-label="Flight offers"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-4 sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <Plane className="h-4 w-4 text-sky-300" />
            <h2 className="text-sm font-semibold tracking-tight">Flight offers</h2>
            <span className="rounded-full border border-white/[0.08] px-2 py-0.5 font-mono text-[9px] text-slate-500">
              {visibleOffers.length} / {offers.length}
            </span>
          </div>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">Hover a fare to trace its route</p>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider ${source === "mock" ? "border-amber-300/20 bg-amber-300/[0.06] text-amber-200" : "border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-200"}`}>
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-current" />
          {sourceLabels[source]}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1 border-b border-white/[0.07] bg-black/10 p-2" role="tablist" aria-label="Sort flight offers">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={sort === tab.id}
            onClick={() => setSort(tab.id)}
            className={`relative rounded-xl px-3 py-2.5 text-left transition ${sort === tab.id ? "bg-white/[0.07]" : "hover:bg-white/[0.03]"}`}
          >
            <span className={`block text-xs font-semibold ${sort === tab.id ? "text-sky-100" : "text-slate-400"}`}>{tab.label}</span>
            <span className="mt-0.5 block font-mono text-[9px] text-slate-600">{tab.preview}</span>
            {sort === tab.id && <motion.span layoutId="sort-indicator" className="absolute bottom-0 left-3 right-3 h-px bg-sky-300 shadow-[0_0_8px_#38BDF8]" />}
          </button>
        ))}
      </div>

      <div className="space-y-4 p-3 sm:p-4">
        <FiltersPanel
          filters={filters}
          airlines={airlines}
          priceBounds={priceBounds}
          currency={currency}
          resultCount={visibleOffers.length}
          onChange={setFilters}
          onReset={() => setFilters(defaultFilters(offers))}
        />

        {visibleOffers.length > 0 ? (
          <motion.div layout className="space-y-3">
            <AnimatePresence mode="popLayout">
              {visibleOffers.map((offer) => (
                <FlightCard
                  key={offer.id}
                  offer={offer}
                  highlighted={hoveredOfferId === offer.id}
                  onHover={onHover}
                  onSelect={onSelect}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center">
            <SearchX className="mb-3 h-7 w-7 text-slate-600" />
            <p className="text-sm font-medium text-slate-300">No offers match these filters</p>
            <p className="mt-1 text-xs text-slate-600">Reset the filters to restore the full route network.</p>
            <button type="button" onClick={() => setFilters(defaultFilters(offers))} className="mt-4 rounded-lg border border-sky-300/20 bg-sky-300/10 px-3 py-2 text-xs text-sky-100">
              Reset filters
            </button>
          </div>
        )}
      </div>
    </motion.section>
  );
}

export function ResultsSkeleton() {
  return (
    <div className="glass-panel rounded-[1.75rem] p-5" aria-label="Loading flight offers" aria-busy="true">
      <div className="mb-5 flex items-center gap-3">
        <span className="h-4 w-4 animate-spin rounded-full border border-sky-300/20 border-t-sky-300" />
        <div>
          <p className="text-sm font-medium text-slate-200">Triangulating the fare network</p>
          <p className="font-mono text-[9px] uppercase tracking-widest text-slate-600">Comparing routes, prices, and durations</p>
        </div>
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
            <div className="flex justify-between">
              <div className="h-10 w-40 rounded-xl bg-white/[0.05]" />
              <div className="h-8 w-20 rounded-lg bg-white/[0.05]" />
            </div>
            <div className="mt-5 h-px bg-gradient-to-r from-transparent via-sky-300/20 to-transparent" />
            <div className="mt-4 h-4 w-3/4 rounded bg-white/[0.04]" />
          </div>
        ))}
      </div>
    </div>
  );
}
