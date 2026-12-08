import { defineField, defineType } from "sanity";
const themes = [
  "God’s love",
  "Worship",
  "Peace",
  "My shepherd",
  "Comforter",
  "Praise",
];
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
  defineField({
    name: "themes",
    type: "array",
    of: [{ type: "string" }],
    options: { list: themes },
  }),
  defineField({ name: "author", type: "string", initialValue: "CSMN" }),
  defineField({ name: "description", type: "text", rows: 3 }),
];
export const song = defineType({
  name: "song",
  title: "Song",
  type: "document",
  fields: [
    ...common,
    defineField({
      name: "duration",
      type: "string",
      description: "Display duration, e.g. 4:17.",
    }),
    defineField({
      name: "lyrics",
      type: "text",
      rows: 16,
      description:
        "Only publish lyrics you have permission to reproduce. Start each section with its heading and separate sections with a blank line.",
    }),
    defineField({
      name: "videoUrl",
      type: "url",
      title: "YouTube or Vimeo URL",
      validation: (r) => r.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "audio",
      type: "file",
      title: "Licensed instrumental audio",
      options: { accept: "audio/*" },
    }),
  ],
});
export const study = defineType({
  name: "study",
  title: "Study",
  type: "document",
  fields: [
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
        "Start each section with its heading. Separate sections with a blank line.",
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
