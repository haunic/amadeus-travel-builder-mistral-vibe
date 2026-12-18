"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Globe2,
  MousePointer2,
  Move,
  Orbit,
  Radio,
  RotateCcw,
  Route,
  SearchX,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AIRPORTS, getAirport } from "@/lib/airports";
import {
  addDays,
  formatCoordinates,
  toDateInputValue,
} from "@/lib/format";
import type {
  DataSource,
  FlightOffer,
  FlightSearchResponse,
  SearchFormState,
} from "@/lib/types";
import { FlightSceneLoader } from "./canvas/flight-scene-loader";
import { BoardingPassModal } from "./ui/boarding-pass-modal";
import { ResultsPanel, ResultsSkeleton } from "./ui/results-panel";
import { SearchPanel } from "./ui/search-panel";

const defaultOrigin = getAirport("JFK") ?? AIRPORTS[0];
const defaultDestination = getAirport("LHR") ?? AIRPORTS[1];
const initialForm: SearchFormState = {
  tripType: "round-trip",
  origin: defaultOrigin,
  destination: defaultDestination,
  departureDate: "",
  returnDate: "",
  adults: 1,
  children: 0,
  cabinClass: "ECONOMY",
};

const presets = [
  { origin: "JFK", destination: "LHR", label: "New York → London" },
  { origin: "SFO", destination: "NRT", label: "San Francisco → Tokyo" },
  { origin: "DXB", destination: "SIN", label: "Dubai → Singapore" },
];

const sourceNames: Record<DataSource, string> = {
  "travel-builder": "Travel Builder",
  "self-service": "Self-Service",
  mock: "Demo mode",
};

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/[0.06] shadow-cyan">
        <Orbit className="h-5 w-5 text-sky-300" />
        <span className="absolute right-1 top-1 h-1 w-1 rounded-full bg-indigo-300 shadow-[0_0_8px_#818CF8]" />
      </div>
      <div>
        <p className="text-sm font-bold tracking-[0.28em] text-white">AETHER</p>
        <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.2em] text-slate-500">Spatial flight intelligence</p>
      </div>
    </div>
  );
}

function RoutePresets({ onSelect }: { onSelect: (origin: string, destination: string) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.35 }}
      className="mx-auto mt-4 flex max-w-5xl flex-wrap items-center justify-center gap-2"
    >
      <span className="mr-1 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-600">Active routes</span>
      {presets.map((preset) => (
        <button
          key={`${preset.origin}-${preset.destination}`}
          type="button"
          onClick={() => onSelect(preset.origin, preset.destination)}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#09111f]/55 px-3 py-1.5 text-[10px] text-slate-400 backdrop-blur-md transition hover:border-sky-300/25 hover:bg-sky-300/[0.06] hover:text-sky-100"
        >
          <span className="font-mono text-sky-300/70">{preset.origin}</span>
          <ArrowRight className="h-3 w-3 text-slate-600" />
          <span className="font-mono text-indigo-300/70">{preset.destination}</span>
          <span className="hidden sm:inline">{preset.label}</span>
        </button>
      ))}
    </motion.div>
  );
}

function Telemetry({
  form,
  offerCount,
  source,
  searched,
  onResetView,
}: {
  form: SearchFormState;
  offerCount: number;
  source: DataSource;
  searched: boolean;
  onResetView: () => void;
}) {
  const activeLocation = form.destination ?? form.origin;
  return (
    <aside className="space-y-4">
      <section className="glass-panel-subtle rounded-2xl p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-400"><Globe2 className="h-4 w-4 text-sky-300" /> Navigation</h2>
          <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-300" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/15 p-3">
          <div>
            <p className="font-mono text-2xl font-semibold text-sky-200">{form.origin?.iataCode ?? "---"}</p>
            <p className="mt-1 max-w-24 truncate text-[9px] text-slate-600">{form.origin?.city ?? "Select origin"}</p>
          </div>
          <Route className="h-4 w-4 text-slate-600" />
          <div className="text-right">
            <p className="font-mono text-2xl font-semibold text-indigo-200">{form.destination?.iataCode ?? "---"}</p>
            <p className="mt-1 max-w-24 truncate text-[9px] text-slate-600">{form.destination?.city ?? "Select destination"}</p>
          </div>
        </div>
        <dl className="mt-4 space-y-3 font-mono text-[9px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="uppercase tracking-wider text-slate-600">Center</dt>
            <dd className="text-right text-slate-400">{activeLocation ? formatCoordinates(activeLocation.latitude, activeLocation.longitude) : "Orbital idle"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="uppercase tracking-wider text-slate-600">Routes</dt>
            <dd className="text-slate-300">{offerCount.toString().padStart(2, "0")} tracked</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="uppercase tracking-wider text-slate-600">Data link</dt>
            <dd className={source === "mock" ? "text-amber-200/70" : "text-emerald-200/70"}>{searched ? sourceNames[source] : "Standby"}</dd>
          </div>
        </dl>
      </section>

      <section className="glass-panel-subtle rounded-2xl p-4">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-400"><MousePointer2 className="h-4 w-4 text-indigo-300" /> Flight deck</h2>
          <button
            type="button"
            onClick={onResetView}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-sky-300/20 bg-sky-300/[0.07] px-2.5 py-1.5 font-mono text-[8px] uppercase tracking-wider text-sky-200 transition hover:border-sky-300/40 hover:bg-sky-300/[0.14]"
          >
            <RotateCcw className="h-3 w-3" /> Reset view
          </button>
        </div>
        <ul className="space-y-3 text-[10px] leading-relaxed text-slate-500">
          <li className="flex items-center gap-3"><MousePointer2 className="h-3.5 w-3.5 text-slate-600" /> Drag anywhere open to orbit</li>
          <li className="flex items-center gap-3"><Move className="h-3.5 w-3.5 text-slate-600" /> Scroll to change altitude</li>
          <li className="flex items-center gap-3"><Route className="h-3.5 w-3.5 text-slate-600" /> Hover a fare to trace hubs</li>
        </ul>
        <p className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-[8px] leading-relaxed text-slate-600">Reset restores route framing with a camera sweep.</p>
      </section>
    </aside>
  );
}

export function FlightSearchApp() {
  const reducedMotion = useReducedMotion() ?? false;
  const [form, setForm] = useState<SearchFormState>(() => {
    const now = new Date();
    return {
      ...initialForm,
      departureDate: toDateInputValue(addDays(now, 14)),
      returnDate: toDateInputValue(addDays(now, 21)),
    };
  });
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [source, setSource] = useState<DataSource>("mock");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [hoveredOfferId, setHoveredOfferId] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<FlightOffer | null>(null);
  const [searchNonce, setSearchNonce] = useState(0);
  const [viewResetNonce, setViewResetNonce] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const clearResults = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setOffers([]);
    setSearched(false);
    setHoveredOfferId(null);
    setError(null);
  }, []);

  const updateForm = useCallback((patch: Partial<SearchFormState>) => {
    clearResults();
    setForm((current) => ({ ...current, ...patch }));
  }, [clearResults]);

  const swapLocations = useCallback(() => {
    clearResults();
    setForm((current) => ({
      ...current,
      origin: current.destination,
      destination: current.origin,
    }));
  }, [clearResults]);

  const selectPreset = useCallback((originCode: string, destinationCode: string) => {
    const origin = getAirport(originCode);
    const destination = getAirport(destinationCode);
    if (origin && destination) {
      updateForm({ origin, destination });
    }
  }, [updateForm]);

  const handleSearch = useCallback(async () => {
    if (!form.origin || !form.destination) {
      setError("Select both an origin and a destination.");
      return;
    }
    if (form.origin.iataCode === form.destination.iataCode) {
      setError("Origin and destination must be different.");
      return;
    }
    const today = toDateInputValue(new Date());
    if (!form.departureDate || form.departureDate < today) {
      setError("Choose a departure date today or in the future.");
      return;
    }
    if (form.tripType === "round-trip" && (!form.returnDate || form.returnDate < form.departureDate)) {
      setError("Choose a return date on or after departure.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setSearched(false);
    setOffers([]);
    setHoveredOfferId(null);
    setSearchNonce((value) => value + 1);

    const params = new URLSearchParams({
      origin: form.origin.iataCode,
      destination: form.destination.iataCode,
      originType: form.origin.subType,
      destinationType: form.destination.subType,
      departureDate: form.departureDate,
      tripType: form.tripType,
      adults: String(form.adults),
      children: String(form.children),
      cabinClass: form.cabinClass,
      currency: "USD",
    });
    if (form.tripType === "round-trip") {
      params.set("returnDate", form.returnDate);
    }

    try {
      const response = await fetch(`/api/flights/search?${params.toString()}`, {
        signal: controller.signal,
      });
      const payload = await response.json() as FlightSearchResponse | { error?: string };
      if (!response.ok) {
        throw new Error("error" in payload && payload.error ? payload.error : "Flight search failed. Please try again.");
      }
      if (!("offers" in payload) || !Array.isArray(payload.offers)) {
        throw new Error("The flight service returned an invalid response.");
      }
      setOffers(payload.offers);
      setSource(payload.source);
      setSearched(true);
    } catch (searchError) {
      if (searchError instanceof DOMException && searchError.name === "AbortError") {
        return;
      }
      setError(searchError instanceof Error ? searchError.message : "Flight search failed. Please try again.");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  }, [form]);

  const closeModal = useCallback(() => setSelectedOffer(null), []);
  const selectOffer = useCallback((offer: FlightOffer) => setSelectedOffer(offer), []);
  const hoverOffer = useCallback((id: string | null) => setHoveredOfferId(id), []);
  const resetView = useCallback(() => setViewResetNonce((value) => value + 1), []);
  const showIdle = !loading && !searched && !error;

  return (
    <main className="relative min-h-screen overflow-hidden">
      <FlightSceneLoader
        origin={form.origin}
        destination={form.destination}
        offers={offers}
        hoveredOfferId={hoveredOfferId}
        searchNonce={searchNonce}
        viewResetNonce={viewResetNonce}
        searching={loading}
        reducedMotion={reducedMotion}
      />
      <div className="hud-grid pointer-events-none fixed inset-0 z-[1]" />
      <div className="pointer-events-none fixed inset-0 z-[2] bg-[linear-gradient(180deg,rgba(5,8,17,0.2)_0%,transparent_35%,rgba(5,8,17,0.45)_100%)]" />

      <div className="pointer-events-none relative z-10 mx-auto flex min-h-screen w-full max-w-[1600px] flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4">
          <Brand />
          <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#09111f]/50 px-3 py-2 font-mono text-[8px] uppercase tracking-[0.18em] text-slate-500 backdrop-blur-md">
            <Radio className="h-3 w-3 text-emerald-300" />
            <span className="hidden sm:inline">Systems nominal</span>
            <span className="h-1 w-1 rounded-full bg-emerald-300 shadow-[0_0_8px_#6EE7B7]" />
          </div>
        </header>

        {showIdle && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mx-auto mb-6 mt-8 max-w-3xl text-center sm:mt-10"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-sky-300/15 bg-sky-300/[0.05] px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-sky-200/70">
              <Sparkles className="h-3 w-3" /> Flight metasearch / spatial HUD
            </div>
            <h1 className="text-glow text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl">
              See the world <span className="bg-gradient-to-r from-sky-300 to-indigo-300 bg-clip-text text-transparent">in motion.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              Compare global fares while every route, connection, and aircraft comes into focus on your interactive flight deck.
            </p>
          </motion.div>
        )}

        <div className={`pointer-events-auto mx-auto w-full max-w-6xl ${showIdle ? "" : "mt-6"}`}>
          <SearchPanel
            form={form}
            loading={loading}
            error={error}
            onChange={updateForm}
            onSwap={swapLocations}
            onSubmit={handleSearch}
          />
          {showIdle && <RoutePresets onSelect={selectPreset} />}
        </div>

        <div className="mt-5 grid flex-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className={`min-w-0 ${loading || searched || error ? "pointer-events-auto" : "pointer-events-none"}`}>
            {loading && <ResultsSkeleton />}
            {!loading && searched && offers.length > 0 && (
              <ResultsPanel
                key={searchNonce}
                offers={offers}
                source={source}
                hoveredOfferId={hoveredOfferId}
                onHover={hoverOffer}
                onSelect={selectOffer}
              />
            )}
            {!loading && searched && offers.length === 0 && (
              <div className="glass-panel flex flex-col items-center rounded-[1.75rem] px-6 py-14 text-center">
                <SearchX className="mb-4 h-8 w-8 text-slate-600" />
                <h2 className="text-lg font-semibold">No flight offers found</h2>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500">Try different dates, a nearby airport, or another cabin class to widen the search.</p>
              </div>
            )}
            {!loading && error && (
              <div className="glass-panel flex items-center gap-4 rounded-2xl border-rose-300/15 p-4">
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-rose-100">Unable to complete the search</p>
                  <p className="mt-1 text-xs text-slate-500">{error}</p>
                </div>
                <button type="button" onClick={handleSearch} className="rounded-lg border border-rose-300/20 px-3 py-2 text-xs text-rose-100 transition hover:bg-rose-300/10">Retry</button>
              </div>
            )}
          </div>
          <div className="pointer-events-none hidden xl:block">
            <Telemetry
              form={form}
              offerCount={offers.length}
              source={source}
              searched={searched}
              onResetView={resetView}
            />
          </div>
        </div>

        <footer className="mt-5 flex items-center justify-between gap-4 border-t border-white/[0.06] pt-4 font-mono text-[8px] uppercase tracking-[0.16em] text-slate-600">
          <span>Aether navigation / Earth orbital view</span>
          <span className="hidden md:inline">Local airport times · Live fare handoff · Reduced-motion aware</span>
          <span>{sourceNames[source]} / {searched ? "Linked" : "Standby"}</span>
        </footer>
      </div>

      <BoardingPassModal offer={selectedOffer} onClose={closeModal} />
    </main>
  );
}
