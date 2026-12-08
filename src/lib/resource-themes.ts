export const themes = [
  "God’s love",
  "Worship",
  "Peace",
  "My shepherd",
  "Comforter",
  "Praise",
];

export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .toLocaleLowerCase()
    .trim();
}

export function normalizeThemes(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values
        .filter((value): value is string => typeof value === "string")
        .map((value) =>
          themes.find(
            (theme) => normalizeSearch(theme) === normalizeSearch(value),
          ),
        )
        .filter((value): value is string => Boolean(value)),
    ),
  ];
}
