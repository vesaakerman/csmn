import { defineField } from "sanity";

export const eventFields = () => [
  defineField({ name: "title", title: "Title", type: "string", validation: (r) => r.required() }),
  defineField({
    name: "startsAt", title: "Beginning date and time", type: "datetime",
    options: { displayTimeZone: "Europe/Amsterdam", allowTimeZoneSwitch: false },
    description: "Amsterdam time, including summer and winter time.",
    validation: (r) => r.required(),
  }),
  defineField({
    name: "endsAt", title: "End date and time (optional)", type: "datetime",
    options: { displayTimeZone: "Europe/Amsterdam", allowTimeZoneSwitch: false },
    validation: (r) => r.custom((end, context) => {
      if (!end) return true;
      const start = context.document?.startsAt;
      return typeof start === "string" && Date.parse(end) > Date.parse(start)
        ? true : "End time must be after the beginning time.";
    }),
  }),
  defineField({
    name: "askDietaryNeeds", title: "Ask about dietary needs", type: "boolean",
    initialValue: false,
    description: "Show a dietary-needs question when members register for this event. Answers are visible to the member and administrators.",
  }),
  defineField({ name: "description", title: "Description", type: "text", rows: 6, validation: (r) => r.required() }),
  defineField({ name: "location", title: "Location", type: "string", validation: (r) => r.required() }),
  defineField({
    name: "category", title: "Category", type: "string",
    options: { list: ["Discover Life", "Community dinner", "Meet & greet", "Outdoors", "Bible study", "Retreat", "Other"] },
  }),
];

export const eventPreview = {
  select: { title: "title", startsAt: "startsAt", date: "date" },
  prepare({ title, startsAt, date }: { title?: string; startsAt?: string; date?: string }) {
    return {
      title: title || "Untitled event",
      subtitle: startsAt && Number.isFinite(Date.parse(startsAt))
        ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" }).format(new Date(startsAt))
        : date,
    };
  },
};
