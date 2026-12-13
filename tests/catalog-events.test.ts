import { test } from "node:test";
import assert from "node:assert/strict";
import { mapCatalogEvents } from "../src/lib/catalog-events";

test("Discover Life dates and community events share one chronological list and retain IDs", () => {
  const community = {
    id: "community-dinner",
    title: "Community dinner",
    description: "Bring a dish",
    startsAt: "2027-01-02T18:00:00+01:00",
    location: "Community hall",
    category: "Community dinner",
  };
  const events = mapCatalogEvents([
    { id: "later-evening", _type: "discoverLifeDate", date: "2027-01-12" },
    { ...community, _type: "communityEvent" },
    { id: "existing-evening", _type: "discoverLifeDate", date: "2026-12-17" },
  ]);
  assert.deepEqual(events.map((event) => event.id), [
    "existing-evening", "community-dinner", "later-evening",
  ]);
  assert.deepEqual(events[1], { ...community, askDietaryNeeds: false });
  assert.equal(events[0].title, "Discover Life evening");
  assert.equal(events[0].location, "CSMN Home");
  assert.equal(events[0].startsAt, "2026-12-17T17:00:00.000Z");
});

test("Discover Life remains at 18:00 Amsterdam across daylight-saving changes", () => {
  const dates = ["2027-03-27", "2027-03-28", "2027-10-30", "2027-10-31"];
  const events = mapCatalogEvents(dates.map((date) => ({
    id: date, _type: "discoverLifeDate", date,
  })));
  assert.deepEqual(events.map((event) => event.startsAt), [
    "2027-03-27T17:00:00.000Z", "2027-03-28T16:00:00.000Z",
    "2027-10-30T16:00:00.000Z", "2027-10-31T17:00:00.000Z",
  ]);
});

test("An evening stays upcoming on its event day until its start", () => {
  const [event] = mapCatalogEvents([
    { id: "tonight", _type: "discoverLifeDate", date: "2026-12-17" },
  ]);
  assert.ok(Date.parse(event.startsAt) > Date.parse("2026-12-17T12:00:00+01:00"));
  assert.ok(Date.parse(event.startsAt) < Date.parse("2026-12-17T19:00:00+01:00"));
});

test("Invalid dates are ignored while valid past events remain available", () => {
  const events = mapCatalogEvents([
    { id: "missing", _type: "discoverLifeDate", date: null },
    { id: "invalid", _type: "discoverLifeDate", date: "2027-02-30" },
    { id: "wrong-shape", _type: "discoverLifeDate", date: "tomorrow" },
    { id: "bad-event", _type: "communityEvent", startsAt: "invalid" },
    { id: "past", _type: "discoverLifeDate", date: "2026-01-01" },
  ]);
  assert.deepEqual(events.map((event) => event.id), ["past"]);
});


test("Existing event titles and schedules are editable; optional end times are validated", () => {
  const events = mapCatalogEvents([
    { id: "edited", _type: "discoverLifeDate", date: "2026-12-17",
      title: "Christmas dinner", startsAt: "2026-12-18T18:30:00+01:00",
      endsAt: "2026-12-18T22:00:00+01:00", location: "New venue", description: "Dinner", category: "Community dinner" },
    { id: "invalid-end", _type: "communityEvent", startsAt: "2026-12-19T17:00:00Z", endsAt: "2026-12-19T16:00:00Z" },
    { id: "no-end", _type: "communityEvent", startsAt: "2026-12-20T17:00:00Z" },
  ]);
  assert.equal(events[0].title, "Christmas dinner");
  assert.equal(events[0].startsAt, "2026-12-18T18:30:00+01:00");
  assert.equal(events[0].endsAt, "2026-12-18T22:00:00+01:00");
  assert.equal(events[0].location, "New venue");
  assert.equal(events[1].endsAt, undefined);
  assert.equal(events[2].endsAt, undefined);
});


test("Dietary question is opt-in for both current and legacy events", () => {
  const events = mapCatalogEvents([
    { id: "off", _type: "communityEvent", startsAt: "2027-01-02T18:00:00Z" },
    { id: "on", _type: "communityEvent", startsAt: "2027-01-02T18:00:00Z", askDietaryNeeds: true },
    { id: "legacy", _type: "discoverLifeDate", date: "2027-01-03", askDietaryNeeds: true },
    { id: "false", _type: "communityEvent", startsAt: "2027-01-02T18:00:00Z", askDietaryNeeds: "true" },
  ]);
  assert.equal(events.find((e) => e.id === "off")?.askDietaryNeeds, false);
  assert.equal(events.find((e) => e.id === "on")?.askDietaryNeeds, true);
  assert.equal(events.find((e) => e.id === "legacy")?.askDietaryNeeds, true);
  assert.equal(events.find((e) => e.id === "false")?.askDietaryNeeds, false);
});
