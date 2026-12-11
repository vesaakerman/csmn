import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { structure } from "./src/sanity/structure";
import {
  song,
  study,
  communityEvent,
} from "./src/sanity/schemaTypes/community";
import { video } from "./src/sanity/schemaTypes/video";
import { topicalStudy } from "./src/sanity/schemaTypes/topicalStudy";
import { chineseRecipe } from "./src/sanity/schemaTypes/chineseRecipe";
import { discoverLifeDate } from "./src/sanity/schemaTypes/discoverLifeDate";
export default defineConfig({
  name: "csmn",
  title: "CSMN Content Studio",
  basePath: "/admin",
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "unconfigured",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  plugins: [structureTool({ structure })],
  schema: {
    templates: (templates) => templates.filter((template) => template.schemaType !== "discoverLifeDate"),
    types: [
      song,
      study,
      communityEvent,
      video,
      topicalStudy,
      chineseRecipe,
      discoverLifeDate,
    ],
  },
});
