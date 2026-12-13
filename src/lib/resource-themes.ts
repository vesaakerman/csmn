export const themes = [
  "God’s love",
  "Worship",
  "Peace",
  "My shepherd",
  "Comforter",
  "Praise",
];

export const studyThemes = [
  "Bible",
  "Prayer",
  "Generosity",
  "Discipleship",
  "Marriage",
];

export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .toLocaleLowerCase()
    .trim();
}

export function normalizeThemes(values: unknown, kind: "song" | "study" = "song"): string[] {
  const allowedThemes = kind === "study" ? studyThemes : themes;
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values
        .filter((value): value is string => typeof value === "string")
        .map((value) =>
          allowedThemes.find(
            (theme) => normalizeSearch(theme) === normalizeSearch(value),
          ),
        )
        .filter((value): value is string => Boolean(value)),
    ),
  ];
}
