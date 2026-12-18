"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Leaf,
  Luggage,
  Plane,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";
import {
  formatDuration,
  formatLocalDate,
  formatLocalTime,
  formatPrice,
} from "@/lib/format";
import type { FlightOffer } from "@/lib/types";
import { TiltCard } from "./tilt-card";

interface BoardingPassModalProps {
  offer: FlightOffer | null;
  onClose: () => void;
}

export function BoardingPassModal({ offer, onClose }: BoardingPassModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!offer) {
      return;
    }
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) {
        return;
      }
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]',
      ));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [offer, onClose]);

  const firstItinerary = offer?.itineraries[0];
  const firstSegment = firstItinerary?.segments[0];
  const lastSegment = firstItinerary?.segments[(firstItinerary?.segments.length ?? 0) - 1];

  return (
    <AnimatePresence>
      {offer && firstSegment && lastSegment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040a]/80 p-3 backdrop-blur-md sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="boarding-pass-title"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="glass-panel max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[1.75rem]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-sky-300">Offer inspection</p>
                <h2 id="boarding-pass-title" className="mt-1 text-lg font-semibold tracking-tight">Digital boarding pass</h2>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} className="icon-button" aria-label="Close boarding pass">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <TiltCard className="boarding-pass-grid relative overflow-hidden rounded-3xl border border-sky-200/20 bg-gradient-to-br from-[#0d1b31]/95 via-[#091321]/95 to-[#111333]/95 p-5 shadow-cyan sm:p-7">
                <div className="specular-line absolute left-[10%] right-[10%] top-0 h-px" />
                <div className="flex items-start justify-between gap-4" style={{ transform: "translateZ(28px)" }}>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-slate-500">Aether / Flight offer</p>
                    <p className="mt-1 font-mono text-[10px] text-sky-300">{offer.airlineName} · {offer.airlineCode}</p>
                  </div>
                  <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-3 py-1 font-mono text-[9px] uppercase tracking-wider text-emerald-200">Offer selected</span>
                </div>

                <div className="my-7 grid grid-cols-[1fr_auto_1fr] items-center gap-4" style={{ transform: "translateZ(45px)" }}>
                  <div>
                    <p className="font-mono text-4xl font-semibold tracking-[-0.06em] text-white sm:text-6xl">{firstSegment.departure.iataCode}</p>
                    <p className="mt-2 font-mono text-xs text-sky-300">{formatLocalTime(firstSegment.departureTime)}</p>
                    <p className="mt-1 text-xs text-slate-500">{firstSegment.departure.city ?? "Departure"}</p>
                  </div>
                  <div className="flex flex-col items-center gap-2 text-sky-300">
                    <span className="h-px w-12 bg-gradient-to-r from-transparent via-sky-300 to-transparent sm:w-24" />
                    <Plane className="h-5 w-5 rotate-45" />
                    <span className="font-mono text-[9px] text-slate-500">{formatDuration(firstItinerary?.durationMinutes ?? 0)}</span>
                    <span className="h-px w-12 bg-gradient-to-r from-transparent via-indigo-300 to-transparent sm:w-24" />
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-4xl font-semibold tracking-[-0.06em] text-white sm:text-6xl">{lastSegment.arrival.iataCode}</p>
                    <p className="mt-2 font-mono text-xs text-indigo-300">{formatLocalTime(lastSegment.arrivalTime)}</p>
                    <p className="mt-1 text-xs text-slate-500">{lastSegment.arrival.city ?? "Arrival"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-dashed border-white/15 pt-5 sm:grid-cols-4" style={{ transform: "translateZ(25px)" }}>
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">Date</p>
                    <p className="mt-1 text-xs font-medium text-slate-200">{formatLocalDate(firstSegment.departureTime)}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">Cabin</p>
                    <p className="mt-1 text-xs font-medium text-slate-200">{offer.cabinClass.replace("_", " ")}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">Baggage</p>
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-200"><Luggage className="h-3 w-3 text-indigo-300" /> {offer.baggage[0]}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">Trip total</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-sky-200">{formatPrice(offer.price.total, offer.price.currency)}</p>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between gap-4 border-t border-dashed border-white/15 pt-5">
                  <div>
                    <p className="font-mono text-[8px] uppercase tracking-widest text-slate-600">Offer reference</p>
                    <p className="mt-1 max-w-52 truncate font-mono text-[10px] text-slate-400">{offer.id}</p>
                  </div>
                  <div className="h-10 w-32 opacity-60" aria-hidden="true" style={{ background: "repeating-linear-gradient(90deg, #bae6fd 0px, #bae6fd 2px, transparent 2px, transparent 5px, #bae6fd 5px, #bae6fd 6px, transparent 6px, transparent 10px)" }} />
                </div>
              </TiltCard>

              <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
                <section className="glass-panel-subtle rounded-2xl p-4">
                  <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300"><Plane className="h-4 w-4 text-sky-300" /> Segment breakdown</h3>
                  <div className="space-y-4">
                    {offer.itineraries.map((itinerary, itineraryIndex) => (
                      <div key={`${offer.id}-segments-${itineraryIndex}`}>
                        <p className="mb-2 font-mono text-[9px] uppercase tracking-widest text-slate-600">{itineraryIndex === 0 ? "Outbound" : "Return"} · {formatDuration(itinerary.durationMinutes)}</p>
                        <div className="space-y-2">
                          {itinerary.segments.map((segment) => (
                            <div key={segment.id} className="rounded-xl border border-white/[0.07] bg-black/15 p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-200">{segment.marketingAirlineName} <span className="font-mono text-sky-300">{segment.marketingAirline}{segment.flightNumber}</span></p>
                                <p className="font-mono text-[9px] text-slate-500">{formatDuration(segment.durationMinutes)}{segment.aircraft ? ` · ${segment.aircraft}` : ""}</p>
                              </div>
                              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3 font-mono text-[10px]">
                                <div>
                                  <p className="text-slate-200">{formatLocalTime(segment.departureTime)} · {segment.departure.iataCode}</p>
                                  <p className="mt-1 text-[9px] text-slate-600">{formatLocalDate(segment.departureTime)}{segment.departure.terminal ? ` · Terminal ${segment.departure.terminal}` : ""}</p>
                                </div>
                                <ArrowUpRight className="h-3.5 w-3.5 text-slate-600" />
                                <div className="text-right">
                                  <p className="text-slate-200">{formatLocalTime(segment.arrivalTime)} · {segment.arrival.iataCode}</p>
                                  <p className="mt-1 text-[9px] text-slate-600">{formatLocalDate(segment.arrivalTime)}{segment.arrival.terminal ? ` · Terminal ${segment.arrival.terminal}` : ""}</p>
                                </div>
                              </div>
                              <p className="mt-2 border-t border-white/[0.05] pt-2 font-mono text-[8px] uppercase tracking-wider text-slate-600">
                                {segment.cabinClass.replace("_", " ")}{segment.bookingCode ? ` · Booking ${segment.bookingCode}` : ""}{segment.fareFamily ? ` · ${segment.fareFamily}` : ""}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <div className="space-y-5">
                  <section className="glass-panel-subtle rounded-2xl p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300"><ShieldCheck className="h-4 w-4 text-indigo-300" /> Fare conditions</h3>
                    <ul className="space-y-3">
                      {offer.fareRules.map((rule, index) => (
                        <li key={`${rule.type}-${index}`} className="border-l border-indigo-300/25 pl-3 text-xs leading-relaxed text-slate-400">{rule.description}</li>
                      ))}
                    </ul>
                    <div className="mt-4 border-t border-white/[0.06] pt-3 text-[10px] leading-relaxed text-slate-500">
                      {offer.baggage.map((bag) => <p key={bag}>{bag}</p>)}
                    </div>
                  </section>

                  <section className="glass-panel-subtle rounded-2xl p-4">
                    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300"><Leaf className="h-4 w-4 text-emerald-300" /> Environmental estimate</h3>
                    <p className="mt-3 font-mono text-2xl text-emerald-200">{offer.co2EmissionsKg !== null ? `${offer.co2EmissionsKg} kg CO₂e` : "Unavailable"}</p>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-500">Estimated per traveler from great-circle segment distances. Aircraft, load factor, and routing affect actual emissions.</p>
                  </section>
                </div>
              </div>

              <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center">
                <p className="max-w-md text-[10px] leading-relaxed text-slate-500">Continue to reconfirm live availability, fare conditions, and payment with the booking provider.</p>
                {offer.bookingUrl ? (
                  <a href={offer.bookingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200/30 bg-gradient-to-r from-sky-400 to-indigo-400 px-5 py-3 text-sm font-semibold text-[#06101d] shadow-cyan transition hover:brightness-110">
                    Continue to booking <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <button type="button" disabled className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-600">Booking link unavailable</button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
