export type CityLocation = {
  id: number;
  city: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
};

// GeoNames populated places only: exclude airports, mountains, and other features.
const populatedPlaces = new Set([
  "PPL",
  "PPLA",
  "PPLA2",
  "PPLA3",
  "PPLA4",
  "PPLA5",
  "PPLC",
  "PPLG",
  "PPLS",
]);
export function cityLocations(payload: unknown): CityLocation[] {
  const rows = (payload as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(rows)) return [];
  const seen = new Set<number>();
  return rows
    .flatMap((row): CityLocation[] => {
      if (!row || typeof row !== "object") return [];
      const r = row as Record<string, unknown>;
      if (
        typeof r.id !== "number" ||
        !Number.isSafeInteger(r.id) ||
        seen.has(r.id) ||
        typeof r.name !== "string" ||
        !r.name.trim() ||
        r.name.length > 120 ||
        typeof r.country !== "string" ||
        !r.country.trim() ||
        r.country.length > 120 ||
        typeof r.feature_code !== "string" ||
        !populatedPlaces.has(r.feature_code) ||
        typeof r.latitude !== "number" ||
        !Number.isFinite(r.latitude) ||
        Math.abs(r.latitude) > 90 ||
        typeof r.longitude !== "number" ||
        !Number.isFinite(r.longitude) ||
        Math.abs(r.longitude) > 180
      )
        return [];
      seen.add(r.id);
      return [
        {
          id: r.id,
          city: r.name,
          country: r.country,
          region: typeof r.admin1 === "string" ? r.admin1 : "",
          latitude: r.latitude,
          longitude: r.longitude,
        },
      ];
    })
    .slice(0, 10);
}
