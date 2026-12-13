import type { CommunityEvent } from "./types";

const amsterdamHour = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Amsterdam",
  hour: "2-digit",
  hourCycle: "h23",
});

function discoverLifeStart(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const utcEvening = new Date(`${date}T18:00:00Z`);
  if (
    !Number.isFinite(utcEvening.getTime()) ||
    utcEvening.toISOString().slice(0, 10) !== date
  ) return null;

  // The old site schedules Discover Life at 18:00 Amsterdam time. At this hour
  // there is no DST ambiguity; determine the winter/summer offset for this date.
  const offsetHours = Number(amsterdamHour.format(utcEvening)) - 18;
  return new Date(utcEvening.getTime() - offsetHours * 60 * 60 * 1000).toISOString();
}

export function mapCatalogEvents(
  records: Record<string, unknown>[],
): CommunityEvent[] {
  const events: CommunityEvent[] = [];
  for (const record of records) {
    const text = (key: string) =>
      typeof record[key] === "string" ? record[key].trim() : "";
    const id = text("id");
    if (!id) continue;
    if (record._type === "discoverLifeDate") {
      const startsAt = text("startsAt") || discoverLifeStart(text("date"));
      if (!startsAt || !Number.isFinite(Date.parse(startsAt))) continue;
      events.push({
        id,
        title: text("title") || "Discover Life evening",
        description: text("description") ||
          "We spend time together during a Chinese dinner, have fun, sing, and study.",
        startsAt,
        location: text("location") || "CSMN Home",
        category: text("category") || "Discover Life",
      });
    } else if (record._type === "communityEvent") {
      const startsAt = text("startsAt");
      if (!Number.isFinite(Date.parse(startsAt))) continue;
      events.push({
        id,
        title: text("title") || "Community event",
        description: text("description"),
        startsAt,
        location: text("location") || "Location to be announced",
        category: text("category") || "Community",
      });
    }
  }
  for (const event of events) {
    const record = records.find((item) => item.id === event.id);
    event.askDietaryNeeds = record?.askDietaryNeeds === true;
    const end = record?.endsAt;
    if (typeof end === "string" && Date.parse(end) > Date.parse(event.startsAt)) {
      event.endsAt = end;
    }
  }
  return events.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
