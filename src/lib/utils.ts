import type { Resource } from "./types";
import { normalizeSearch, normalizeThemes } from "./resource-themes";
export { themes } from "./resource-themes";
export function chineseCount(title: string) {
  return (title.match(/\p{Script=Han}/gu) || []).length;
}
export function filterResources(
  items: Resource[],
  query: string,
  theme: string,
  letter: string,
  count: string,
) {
  return items.filter(
    (r) =>
      (!query ||
        normalizeSearch(
          [
            r.title,
            r.titleEnglish,
            r.titleChinese,
            r.author,
            r.performer,
            r.description,
            r.searchTerms,
            ...r.themes,
          ].join(" "),
        ).includes(normalizeSearch(query))) &&
      (!theme ||
        normalizeThemes(r.themes, r.kind).includes(normalizeThemes([theme], r.kind)[0])) &&
      (!letter ||
        (r.language === "en" &&
          (r.titleEnglish || r.title).toUpperCase().startsWith(letter))) &&
      (!count ||
        (r.language === "zh" &&
          (count === "1–3"
            ? chineseCount(r.titleChinese || r.title) >= 1 &&
              chineseCount(r.titleChinese || r.title) <= 3
            : count === "9+"
              ? chineseCount(r.titleChinese || r.title) >= 9
              : chineseCount(r.titleChinese || r.title) === Number(count)))),
  );
}
export function mediaEmbed(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return null;
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be" && /^\/[\w-]{11}$/.test(u.pathname))
      return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === "youtube.com") {
      const id =
        u.searchParams.get("v") ||
        u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})$/)?.[1];
      if (id && /^[\w-]{11}$/.test(id))
        return `https://www.youtube-nocookie.com/embed/${id}`;
    }
    if (host === "vimeo.com" && /^\/\d+$/.test(u.pathname))
      return `https://player.vimeo.com/video${u.pathname}`;
  } catch {}
  return null;
}
export function safeUrl(url?: string | null) {
  if (!url) return undefined;
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}
export const fullName = (m?: { first_name: string; last_name: string }) =>
  m
    ? `${m.first_name} ${m.last_name}`.trim() || "Community member"
    : "Community member";
export const initials = (m?: { first_name: string; last_name: string }) =>
  m ? `${m.first_name[0] || ""}${m.last_name[0] || ""}` : "?";
export const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Europe/Amsterdam",
  }).format(new Date(date));
