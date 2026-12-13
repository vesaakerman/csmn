import "server-only";
import { createClient } from "@sanity/client";
import { demoCatalog } from "./demo";
import type { Catalog } from "./types";
import { mapCatalogResources } from "./catalog-resources";
import { mapCatalogEvents } from "./catalog-events";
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
 "resources": *[_type in ["song","study","video","topicalStudy"] && !(_id in path("drafts.**"))]{"id":_id,_type,title,titleEnglish,titleChinese,language,themes,tags,author,performer,description,searchTerms,duration,days,lyrics,lyricsUrl,metadataSources,content,videoUrl,collection,"audioUrl":audio.asset->url,"fileUrl":file.asset->url},
 "events": *[_type in ["communityEvent","discoverLifeDate"] && !(_id in path("drafts.**"))]{"id":_id,_type,date,title,description,startsAt,endsAt,location,category,askDietaryNeeds}
 }`,
      {},
      { cache: "no-store" },
    );
    const resources = mapCatalogResources(result.resources);
    return { resources, events: mapCatalogEvents(result.events), source: "sanity" };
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
