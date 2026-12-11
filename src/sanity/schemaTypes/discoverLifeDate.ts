import { defineField, defineType } from "sanity";
import { eventFields, eventPreview } from "./eventFields";

export const discoverLifeDate = defineType({
  name: "discoverLifeDate",
  title: "Discover Life evening",
  type: "document",
  fields: [
    ...eventFields(),
    // Retain the original date for compatibility with the previous website.
    defineField({ name: "date", title: "Original date", type: "date", hidden: true, readOnly: true }),
  ],
  preview: eventPreview,
});
