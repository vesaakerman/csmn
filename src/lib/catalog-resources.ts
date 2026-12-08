import type { Resource } from "./types";
import { normalizeThemes } from "./resource-themes";

export function mapCatalogResources(
  records: Record<string, unknown>[],
): Resource[] {
  return records
    .filter(
      (r) =>
        r._type !== "video" ||
        ["english-worship", "chinese-worship"].includes(String(r.collection)),
    )
    .map((r): Resource => {
      const kind = ["song", "video"].includes(String(r._type))
        ? "song"
        : "study";
      const text = (key: string) =>
        typeof r[key] === "string" ? r[key].trim() : "";
      const selectedThemes = normalizeThemes(r.themes);
      return {
        id: text("id"),
        kind,
        title: text("title") || "Untitled",
        language:
          r.language === "zh" ||
          (!r.language && r.collection === "chinese-worship")
            ? "zh"
            : "en",
        themes: selectedThemes.length
          ? selectedThemes
          : normalizeThemes(r.tags),
        author: text("author") || (kind === "study" ? "CSMN" : ""),
        performer: text("performer"),
        titleEnglish: text("titleEnglish"),
        titleChinese: text("titleChinese"),
        description: text("description"),
        searchTerms: text("searchTerms"),
        duration: text("duration"),
        lyrics: text("lyrics"),
        content: text("content"),
        videoUrl: text("videoUrl"),
        audioUrl: text("audioUrl"),
        fileUrl: text("fileUrl"),
        days: typeof r.days === "number" ? r.days : undefined,
      };
    });
}
