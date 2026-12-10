"use client";
import { useEffect, useRef, useState } from "react";
import type { CityLocation } from "@/lib/cities";
import { Field } from "./ui";

type Location = {
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
};
export function CitySearch({
  location,
  onChange,
}: {
  location: Location;
  onChange: (value: Location) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CityLocation[]>([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const cancel = () => {
    active.current?.abort();
    active.current = null;
    setBusy(false);
  };
  const search = async () => {
    cancel();
    setError("");
    setResults([]);
    setSearched(false);
    if ([...query.trim()].length < 2) {
      setError("Enter at least 2 characters.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      const response = await fetch(
        `/api/cities?q=${encodeURIComponent(query.trim())}`,
        { signal: controller.signal },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "City search failed. Please try again.");
      if (active.current !== controller) return;
      setResults(data.cities);
      setSearched(true);
    } catch (e) {
      if (active.current === controller && !controller.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "City search failed. Please try again.",
        );
    } finally {
      if (active.current === controller) setBusy(false);
    }
  };
  const hasPin = location.latitude != null && location.longitude != null;
  return (
    <div className="city-search">
      <div className="city-search-controls">
        <Field
          label="Find a map city"
          hint="Search a city or town worldwide, then choose its country and region."
        >
          <input
            value={query}
            maxLength={120}
            placeholder="City name, e.g. Groningen or Beijing"
            autoComplete="off"
            onChange={(e) => {
              cancel();
              setQuery(e.target.value);
              setResults([]);
              setSearched(false);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void search();
              }
            }}
          />
        </Field>
        <button
          type="button"
          className="button"
          disabled={busy || [...query.trim()].length < 2}
          onClick={() => void search()}
        >
          {busy ? "Searching…" : "Find city"}
        </button>
      </div>
      <div aria-live="polite" role="status">
        {busy && <p className="muted small">Looking for cities…</p>}
        {error && <p className="error-text">{error}</p>}
        {searched && !results.length && (
          <p>
            No cities found. Try the full name, a nearby town, or another
            spelling.
          </p>
        )}
        {results.length > 0 && (
          <p className="muted small">Choose a city for your map pin:</p>
        )}
      </div>
      {results.length > 0 && (
        <ul className="city-search-results" aria-label="Matching cities">
          {results.map((city) => (
            <li key={city.id}>
              <button
                type="button"
                onClick={() => {
                  cancel();
                  onChange({
                    city: city.city,
                    country: city.country,
                    latitude: city.latitude,
                    longitude: city.longitude,
                  });
                  setResults([]);
                  setSearched(false);
                  setQuery("");
                  setError("");
                }}
              >
                <strong>{city.city}</strong>
                <span>
                  {[city.region, city.country].filter(Boolean).join(", ")}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="city-pin-status">
        <p role="status">
          {hasPin
            ? `Map pin: ${location.city}, ${location.country}. Save your profile to keep changes.`
            : "No map pin selected. You can still save your city and country as text."}
        </p>
        {hasPin && (
          <button
            type="button"
            className="text-button"
            onClick={() => {
              cancel();
              setResults([]);
              setSearched(false);
              onChange({ ...location, latitude: null, longitude: null });
            }}
          >
            Remove map pin
          </button>
        )}
      </div>
      <small className="muted">
        City centres only. City data:{" "}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open-Meteo
        </a>{" "}
        /{" "}
        <a
          href="https://www.geonames.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          GeoNames
        </a>
        .
      </small>
    </div>
  );
}
