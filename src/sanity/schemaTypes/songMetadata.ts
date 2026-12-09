import { defineField, type FieldDefinition } from "sanity";
import { themes } from "../../lib/resource-themes";

export const themeField = () =>
  defineField({
    name: "themes",
    title: "Themes",
    type: "array",
    of: [{ type: "string" }],
    options: { list: themes },
    description:
      "Choose all that apply. My shepherd: guidance, trust and provision. Comforter: the Holy Spirit, comfort and renewed strength. Peace: rest and assurance.",
    validation: (rule) => rule.unique(),
  });

export function songMetadataFields(legacyVideo = false) {
  const fields = [
    defineField({
      name: "language",
      title: "Song language",
      type: "string",
      options: {
        list: [
          { title: "English", value: "en" },
          { title: "中文", value: "zh" },
        ],
      },
      description: "The language sung in this recording.",
    }),
    defineField({
      name: "titleEnglish",
      title: "English title",
      type: "string",
      description: "Used for search and English alphabetical filtering.",
    }),
    defineField({
      name: "titleChinese",
      title: "Chinese title",
      type: "string",
      description:
        "One Chinese title only, without an English translation or a second spelling. Used for the Chinese character-count filter.",
    }),
    themeField(),
    defineField({
      name: "author",
      title: "Songwriters / composers",
      type: "string",
      description:
        "Verified words and music credits. Leave blank when unknown; a performer or publisher is not necessarily the songwriter.",
    }),
    defineField({
      name: "performer",
      title: "Performer / artist",
      type: "string",
      description:
        "The performer of the linked recording, when credited. Do not use the uploader's name unless they are the performer.",
    }),
    defineField({
      name: "duration",
      title: "Recording duration",
      type: "string",
      description: "Length of the linked recording, e.g. 4:17 or 1:02:30.",
      validation: (rule) =>
        rule.regex(/^(?:\d+:)?[0-5]?\d:[0-5]\d$/, { name: "m:ss or h:mm:ss" }),
    }),
    defineField({
      name: "lyrics",
      title: "Lyrics",
      type: "text",
      rows: 16,
      description:
        "Add lyrics only when you have permission to reproduce them. Start each section with its heading and separate sections with a blank line.",
    }),
    defineField({
      name: "lyricsUrl",
      title: "Official lyrics link",
      type: "url",
      description:
        "Link to the artist or publisher's lyrics page in the song's language. Displayed when the Lyrics field is empty. English songs can also use an existing Hillsong lyrics page from Metadata sources.",
      validation: (rule) => rule.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "audio",
      title: "Instrumental audio",
      type: "file",
      options: { accept: "audio/*" },
      description:
        "Upload an instrumental recording you are permitted to share.",
    }),
    defineField({
      name: "metadataSources",
      title: "Metadata sources",
      type: "array",
      of: [{ type: "url" }],
      description:
        "Source links for credits and recording details. An official Hillsong lyrics link may be shown for English songs; the full source list stays in Studio.",
    }),
    defineField({
      name: "metadataNotes",
      title: "Metadata notes",
      type: "text",
      rows: 4,
      description:
        "Classification rationale, missing information and items needing an editor's review. Not shown in the public library.",
    }),
  ];
  return fields.map((field): FieldDefinition => ({
    ...field,
    hidden: legacyVideo
      ? ({ document }) =>
          !["english-worship", "chinese-worship"].includes(
            String(document?.collection),
          )
      : false,
  }));
}
