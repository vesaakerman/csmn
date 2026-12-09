import { defineField, defineType } from "sanity";
import { songMetadataFields, themeField } from "./songMetadata";
const common = [
  defineField({
    name: "title",
    type: "string",
    validation: (r) => r.required(),
  }),
  defineField({
    name: "slug",
    type: "slug",
    options: { source: "title" },
    validation: (r) => r.required(),
  }),
  defineField({
    name: "language",
    type: "string",
    options: {
      list: [
        { title: "English", value: "en" },
        { title: "中文", value: "zh" },
      ],
    },
    initialValue: "en",
    validation: (r) => r.required(),
  }),
  themeField(),
  defineField({ name: "author", type: "string", initialValue: "CSMN" }),
  defineField({ name: "description", type: "text", rows: 3 }),
];
export const song = defineType({
  name: "song",
  title: "Song",
  type: "document",
  fields: [
    ...common.filter(
      (field) => !["language", "themes", "author"].includes(field.name),
    ),
    ...songMetadataFields(),
    defineField({
      name: "videoUrl",
      type: "url",
      title: "YouTube or Vimeo URL",
      validation: (r) => r.uri({ scheme: ["https"] }),
    }),
  ],
});
export const study = defineType({
  name: "study",
  title: "Study",
  type: "document",
  fields: [
    defineField({
      name: "contentImages",
      type: "array",
      of: [{ type: "image" }],
      hidden: true,
    }),
    ...common,
    defineField({
      name: "days",
      type: "number",
      validation: (r) => r.integer().min(1).max(365),
    }),
    defineField({
      name: "content",
      type: "text",
      rows: 20,
      description:
        "Use ## before section headings and blank lines between paragraphs. Images can use ![description](https://cdn.sanity.io/...). Update this content when replacing the original file.",
    }),
    defineField({
      name: "file",
      type: "file",
      options: { accept: ".pdf,.pptx" },
    }),
  ],
});
export const communityEvent = defineType({
  name: "communityEvent",
  title: "Community event",
  type: "document",
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "description",
      type: "text",
      rows: 6,
      validation: (r) => r.required(),
    }),
    defineField({
      name: "startsAt",
      type: "datetime",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "location",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "category",
      type: "string",
      options: {
        list: [
          "Community dinner",
          "Meet & greet",
          "Outdoors",
          "Bible study",
          "Retreat",
          "Other",
        ],
      },
    }),
  ],
});
