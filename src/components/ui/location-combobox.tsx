"use client";

import { LoaderCircle, MapPin, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { formatCoordinates } from "@/lib/format";
import type { Location, LocationSearchResponse } from "@/lib/types";

interface LocationComboboxProps {
  id: string;
  label: string;
  value: Location | null;
  onChange: (location: Location | null) => void;
  placeholder: string;
  excludeCode?: string;
}

export function formatLocationValue(location: Location): string {
  return `${location.city} (${location.iataCode})`;
}

export function LocationCombobox({
  id,
  label,
  value,
  onChange,
  placeholder,
  excludeCode,
}: LocationComboboxProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Location[]>([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const displayValue = editing ? query : value ? formatLocationValue(value) : query;
  const visibleResults = results.filter((location) => location.iataCode !== excludeCode);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    if (!editing || query.trim().length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setFailed(false);
      try {
        const response = await fetch(`/api/locations?query=${encodeURIComponent(query.trim())}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Location search failed");
        }
        const payload = await response.json() as LocationSearchResponse;
        if (currentRequest === requestId.current) {
          setResults(payload.locations.filter((location) => location.iataCode !== excludeCode));
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (currentRequest === requestId.current) {
          setResults([]);
          setFailed(true);
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [editing, excludeCode, query]);

  const resetTransient = () => {
    setResults([]);
    setLoading(false);
    setFailed(false);
  };

  const selectLocation = (location: Location) => {
    onChange(location);
    setEditing(false);
    setQuery("");
    resetTransient();
  };

  const clear = () => {
    onChange(null);
    setEditing(true);
    setQuery("");
    resetTransient();
    inputRef.current?.focus();
  };

  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="label-hud">{label}</label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300/70" />
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={editing && query.trim().length >= 2}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          autoComplete="off"
          spellCheck={false}
          className="input-hud py-3 pl-10 pr-16 font-medium"
          placeholder={placeholder}
          value={displayValue}
          onFocus={(event) => {
            setEditing(true);
            setQuery("");
            resetTransient();
            event.currentTarget.select();
          }}
          onBlur={() => {
            setEditing(false);
            setQuery("");
            resetTransient();
          }}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setEditing(true);
            setQuery(nextQuery);
            onChange(null);
            resetTransient();
            setLoading(nextQuery.trim().length >= 2);
          }}
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
          {loading && <LoaderCircle className="h-4 w-4 animate-spin text-sky-300" />}
          {!loading && !editing && value && (
            <span className="rounded-md border border-sky-300/20 bg-sky-300/10 px-2 py-1 font-mono text-[10px] text-sky-200">
              {value.iataCode}
            </span>
          )}
          {(value || query) && !loading && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={clear}
              aria-label={`Clear ${label}`}
              className="text-slate-500 transition hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {editing && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-white/10 bg-[#080f1d]/95 p-1.5 shadow-glass backdrop-blur-2xl">
          <div id={listboxId} role="listbox" aria-label={`${label} suggestions`}>
            {visibleResults.map((location) => (
              <button
                type="button"
                role="option"
                aria-selected={false}
                key={location.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectLocation(location)}
                className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-sky-300/[0.08]"
              >
                <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] font-mono text-xs font-semibold text-sky-200">
                  {location.iataCode}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-100">{location.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {location.city}{location.country ? `, ${location.country}` : ""}
                  </span>
                  <span className="mt-1 block font-mono text-[9px] text-slate-600">
                    {formatCoordinates(location.latitude, location.longitude)}
                  </span>
                </span>
                <span className="rounded border border-white/[0.08] px-1.5 py-0.5 font-mono text-[8px] tracking-wider text-slate-500">
                  {location.subType}
                </span>
              </button>
            ))}
            {!loading && visibleResults.length === 0 && !failed && (
              <p className="px-3 py-4 text-center text-xs text-slate-500">No matching airports or cities.</p>
            )}
            {failed && (
              <p className="px-3 py-4 text-center text-xs text-rose-300">Location search failed. Try again.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
