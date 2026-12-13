import type { Resource } from "./types";
import { normalizeThemes } from "./resource-themes";
import { safeUrl } from "./utils";

function officialLyricsSource(sources: unknown): string | undefined {
  if (!Array.isArray(sources)) return undefined;
  return sources.find((source) => {
    if (typeof source !== "string" || !safeUrl(source)) return false;
    const url = new URL(source);
    return (
      ["hillsong.com", "www.hillsong.com"].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      /\/lyrics\/?$/.test(url.pathname)
    );
  });
}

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
      const selectedThemes = normalizeThemes(r.themes, kind);
      const language =
        r.language === "zh" ||
        (!r.language && r.collection === "chinese-worship")
          ? "zh"
          : "en";
      return {
        id: text("id"),
        kind,
        title: text("title") || "Untitled",
        language,
        themes: selectedThemes.length
          ? selectedThemes
          : normalizeThemes(r.tags, kind),
        author: text("author") || (kind === "study" ? "CSMN" : ""),
        performer: text("performer"),
        titleEnglish: text("titleEnglish"),
        titleChinese: text("titleChinese"),
        description: text("description"),
        searchTerms: text("searchTerms"),
        duration: text("duration"),
        lyrics: text("lyrics"),
        lyricsUrl:
          kind === "song"
            ? safeUrl(text("lyricsUrl")) ||
              (language === "en"
                ? officialLyricsSource(r.metadataSources)
                : undefined)
            : undefined,
        content: text("content"),
        videoUrl: text("videoUrl"),
        audioUrl: text("audioUrl"),
        fileUrl: text("fileUrl"),
        days: typeof r.days === "number" ? r.days : undefined,
      };
    });
}
