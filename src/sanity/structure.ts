import type { StructureResolver } from "sanity/structure";

// Keep the original document types and IDs so existing saved resources stay valid.
// These lists group old and new schemas using the same categories as the website.
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .id("songs")
        .title("Songs")
        .child(
          S.documentList()
            .id("songs")
            .title("Songs")
            .apiVersion("2026-01-01")
            .filter(
              '_type == "song" || (_type == "video" && collection in ["english-worship", "chinese-worship"])',
            )
            .defaultOrdering([{ field: "title", direction: "asc" }])
            .initialValueTemplates([S.initialValueTemplateItem("song")]),
        ),
      S.listItem()
        .id("studies")
        .title("Studies")
        .child(
          S.documentList()
            .id("studies")
            .title("Studies")
            .apiVersion("2026-01-01")
            .filter('_type in ["study", "topicalStudy"]')
            .defaultOrdering([{ field: "title", direction: "asc" }])
            .initialValueTemplates([S.initialValueTemplateItem("study")]),
        ),
      S.listItem()
        .id("events")
        .title("Events")
        .child(
          S.documentList()
            .id("events")
            .title("Events")
            .apiVersion("2026-01-01")
            .filter('_type in ["communityEvent", "discoverLifeDate"]')
            .defaultOrdering([{ field: "startsAt", direction: "asc" }])
            .initialValueTemplates([S.initialValueTemplateItem("communityEvent")]),
        ),
      S.divider(),
      S.documentTypeListItem("video")
        .title("Other videos")
        .child(
          S.documentTypeList("video")
            .title("Other videos")
            .apiVersion("2026-01-01")
            .filter(
              '_type == "video" && !(coalesce(collection, "") in ["english-worship", "chinese-worship"])',
            ),
        ),
      S.documentTypeListItem("chineseRecipe").title("Chinese recipes"),
    ]);
