"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Clock3, Leaf, Luggage, Plane } from "lucide-react";
import { AIRLINE_COLORS } from "@/lib/airlines";
import {
  formatDuration,
  formatLocalDate,
  formatLocalTime,
  formatPrice,
  getItineraryStops,
  getOfferDuration,
} from "@/lib/format";
import type { FlightItinerary, FlightOffer } from "@/lib/types";

interface FlightCardProps {
  offer: FlightOffer;
  highlighted: boolean;
  onHover: (id: string | null) => void;
  onSelect: (offer: FlightOffer) => void;
}

function layoverMinutes(itinerary: FlightItinerary, index: number): number {
  const current = itinerary.segments[index];
  const next = itinerary.segments[index + 1];
  if (!current || !next) {
    return 0;
  }
  const milliseconds = new Date(next.departureTime).getTime() - new Date(current.arrivalTime).getTime();
  return Number.isFinite(milliseconds) ? Math.max(0, Math.round(milliseconds / 60000)) : 0;
}

function ItineraryTimeline({ itinerary, index }: { itinerary: FlightItinerary; index: number }) {
  const first = itinerary.segments[0];
  const last = itinerary.segments[itinerary.segments.length - 1];
  if (!first || !last) {
    return null;
  }
  const stops = getItineraryStops(itinerary);

  return (
    <div className="border-t border-white/[0.06] py-3 first:border-t-0 first:pt-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
        <span>{itinerary.segments.length > 0 && index === 0 ? "Outbound" : "Return"} · {formatLocalDate(first.departureTime)}</span>
        <span>{formatDuration(itinerary.durationMinutes)}</span>
      </div>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
        <div>
          <p className="font-mono text-lg font-semibold tracking-tight text-white">{formatLocalTime(first.departureTime)}</p>
          <p className="font-mono text-[10px] text-sky-300">{first.departure.iataCode}{first.departure.terminal ? ` · T${first.departure.terminal}` : ""}</p>
        </div>
        <div className="relative px-1 py-3">
          <div className="h-px bg-gradient-to-r from-sky-300/20 via-sky-300/70 to-indigo-300/30" />
          <span className="absolute left-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-sky-300 shadow-[0_0_8px_#38BDF8]" />
          <span className="absolute right-0 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-indigo-300 shadow-[0_0_8px_#818CF8]" />
          <Plane className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 text-sky-200" />
          {itinerary.segments.slice(0, -1).map((segment, segmentIndex) => (
            <span
              key={segment.id}
              className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-200/60 bg-[#0b1324]"
              style={{ left: `${((segmentIndex + 1) / itinerary.segments.length) * 100}%` }}
            />
          ))}
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-semibold tracking-tight text-white">{formatLocalTime(last.arrivalTime)}</p>
          <p className="font-mono text-[10px] text-indigo-300">{last.arrival.iataCode}{last.arrival.terminal ? ` · T${last.arrival.terminal}` : ""}</p>
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[9px] text-slate-500">
        <span className={stops === 0 ? "text-emerald-300/80" : "text-amber-200/70"}>
          {stops === 0 ? "Direct" : `${stops} stop${stops === 1 ? "" : "s"}`}
        </span>
        {itinerary.segments.slice(0, -1).map((segment, segmentIndex) => (
          <span key={`layover-${segment.id}`}>
            {formatDuration(layoverMinutes(itinerary, segmentIndex))} in {itinerary.segments[segmentIndex + 1].departure.iataCode}
          </span>
        ))}
      </div>
    </div>
  );
}

export function FlightCard({ offer, highlighted, onHover, onSelect }: FlightCardProps) {
  const color = AIRLINE_COLORS[offer.airlineCode] ?? "#38BDF8";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      onMouseEnter={() => onHover(offer.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(offer.id)}
      onBlur={() => onHover(null)}
      className={`group rounded-2xl border p-4 transition-colors ${
        highlighted
          ? "border-sky-300/40 bg-sky-300/[0.07] shadow-cyan"
          : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16] hover:bg-white/[0.04]"
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-10 w-11 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold"
            style={{ color, borderColor: `${color}45`, backgroundColor: `${color}12` }}
          >
            {offer.airlineCode}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-100">{offer.airlineName}</p>
            <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500">
              {offer.merchantCode !== offer.airlineCode ? `Sold by ${offer.merchantCode} · ` : ""}
              {offer.cabinClass.replace("_", " ")}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-xl font-semibold tracking-tight text-white">{formatPrice(offer.price.total, offer.price.currency)}</p>
          <p className="font-mono text-[9px] text-slate-500">
            {offer.price.perAdult ? `${formatPrice(offer.price.perAdult, offer.price.currency)} / adult` : "trip total"}
          </p>
        </div>
      </div>

      <div>
        {offer.itineraries.map((itinerary, index) => (
          <ItineraryTimeline key={`${offer.id}-${index}`} itinerary={itinerary} index={index} />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-400">
          <Clock3 className="h-3 w-3 text-sky-300/70" /> {formatDuration(getOfferDuration(offer))} total
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-400">
          <Luggage className="h-3 w-3 text-indigo-300/70" /> {offer.baggage[0]}
        </span>
        {offer.co2EmissionsKg !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/10 bg-emerald-300/[0.04] px-2.5 py-1 text-[10px] text-emerald-200/70">
            <Leaf className="h-3 w-3" /> {offer.co2EmissionsKg} kg CO₂e
          </span>
        )}
        <button
          type="button"
          onClick={() => onSelect(offer)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-sky-300/20 bg-sky-300/10 px-3 py-2 text-xs font-semibold text-sky-100 transition group-hover:border-sky-300/40 group-hover:bg-sky-300/15"
        >
          Select flight <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.article>
  );
}
