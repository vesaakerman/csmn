import { defineField } from "sanity";
import { studyThemes } from "../../lib/resource-themes";

// Both original topical studies and newer studies use the website's filter fields.
export function studyMetadataFields() {
  return [
    defineField({
      name: "language",
      title: "Study language",
      type: "string",
      options: {
        list: [
          { title: "English studies", value: "en" },
          { title: "Chinese studies / 中文", value: "zh" },
        ],
        layout: "radio",
      },
      initialValue: "en",
      description:
        "Choose the language of the study material. This determines whether it appears in the English alphabet or Chinese character-count filters.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "titleEnglish",
      title: "English title",
      type: "string",
      description:
        "Optional. Used for search and English alphabetical filtering. Leave blank to use the main title.",
    }),
    defineField({
      name: "titleChinese",
      title: "Chinese title",
      type: "string",
      description:
        "Optional. Enter one Chinese title without an English translation or a second spelling. Used for search and Chinese character-count filtering. Leave blank to use the main title.",
    }),
    defineField({
      name: "themes",
      title: "Topics",
      type: "array",
      of: [{ type: "string" }],
      options: { list: studyThemes },
      description:
        "Choose all topics that apply to this study. These topics appear on Explore Studies and Saved Studies. Leave blank if none applies.",
      validation: (rule) => rule.unique(),
    }),
  ];
}
