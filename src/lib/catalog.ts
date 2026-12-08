import "server-only";
import { createClient } from "@sanity/client";
import { demoCatalog } from "./demo";
import type { Catalog, Resource } from "./types";
export async function getCatalog(): Promise<Catalog> {
  if (!process.env.NEXT_PUBLIC_SANITY_PROJECT_ID)
    return process.env.NEXT_PUBLIC_DEMO_MODE === "true"
      ? demoCatalog
      : { resources: [], events: [], source: "unconfigured" };
  try {
    const client = createClient({
      projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
      dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
      apiVersion: "2026-01-01",
      useCdn: false,
      token: process.env.SANITY_API_READ_TOKEN,
    });
    const result = await client.fetch(
      `{
 "resources": *[_type in ["song","study","video","topicalStudy"] && !(_id in path("drafts.**"))]{"id":_id,_type,title,language,themes,tags,author,description,duration,days,lyrics,content,videoUrl,collection,"audioUrl":audio.asset->url,"fileUrl":file.asset->url},
 "events": *[_type == "communityEvent" && !(_id in path("drafts.**"))] | order(startsAt asc){"id":_id,title,description,startsAt,location,category}
 }`,
      {},
      { cache: "no-store" },
    );
    const resources: Resource[] = result.resources
      .filter(
        (r: { _type: string; collection?: string }) =>
          r._type !== "video" ||
          ["english-worship", "chinese-worship"].includes(r.collection || ""),
      )
      .map((r: Record<string, unknown>) => ({
        ...r,
        kind: ["song", "video"].includes(String(r._type)) ? "song" : "study",
        title: typeof r.title === "string" ? r.title : "Untitled",
        language:
          r.language || (r.collection === "chinese-worship" ? "zh" : "en"),
        themes: r.themes || r.tags || [],
        author: r.author || "CSMN",
        description: r.description || "",
      }));
    return { resources, events: result.events, source: "sanity" };
  } catch {
    return {
      resources: [],
      events: [],
      source: "error",
      error:
        "The content library is temporarily unavailable. Please try again later.",
    };
  }
}
