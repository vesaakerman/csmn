import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chineseCount,
  filterResources,
  mediaEmbed,
  safeUrl,
} from "../src/lib/utils";
import { demoResources } from "../src/lib/demo";
import { mapCatalogResources } from "../src/lib/catalog-resources";
import { normalizeThemes } from "../src/lib/resource-themes";
test("Chinese title groups count Han characters, not punctuation or Latin characters", () => {
  assert.equal(chineseCount("爱，永不止息! ABC"), 5);
  assert.deepEqual(
    filterResources(demoResources, "", "", "", "1–3").map((r) => r.id),
    ["praise"],
  );
  assert.equal(
    filterResources(demoResources, "", "Worship", "B", "").length,
    1,
  );
});
test("Search matches translated titles and author metadata", () => {
  assert.ok(
    filterResources(demoResources, "newton", "", "", "").some(
      (r) => r.id === "amazing-grace",
    ),
  );
  assert.equal(
    filterResources(demoResources, "平安", "", "", "")[0].id,
    "peace-study",
  );
});
test("Only known secure video hosts can become iframe sources", () => {
  assert.equal(
    mediaEmbed("https://youtu.be/abcdefghijk"),
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  );
  assert.equal(
    mediaEmbed("https://www.youtube.com/watch?v=abcdefghijk"),
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  );
  assert.equal(
    mediaEmbed("https://vimeo.com/12345"),
    "https://player.vimeo.com/video/12345",
  );
  for (const u of [
    "javascript:alert(1)",
    "https://youtube.com.evil.example/watch?v=abcdefghijk",
    "http://youtube.com/watch?v=abcdefghijk",
    "https://evil.example/",
  ])
    assert.equal(mediaEmbed(u), null);
  assert.equal(safeUrl("javascript:alert(1)"), undefined);
});

test("Legacy worship videos use the same themes as native songs", () => {
  const resources = mapCatalogResources([
    {
      id: "legacy",
      _type: "video",
      title: "A song",
      collection: "english-worship",
      themes: ["God's love", " worship "],
    },
    {
      id: "native",
      _type: "song",
      title: "Another song",
      themes: ["God’s love", "Praise"],
    },
    {
      id: "general",
      _type: "video",
      title: "A general video",
      collection: "videos",
      themes: ["Praise"],
    },
  ]);
  assert.deepEqual(
    filterResources(resources, "", "God’s love", "", "").map((r) => r.id),
    ["legacy", "native"],
  );
  assert.equal(filterResources(resources, "God's love", "", "", "").length, 2);
  assert.deepEqual(normalizeThemes(["Praise", "praise", "tag1", null]), [
    "Praise",
  ]);
  assert.equal(resources[0].author, "");
});

test("A primary Chinese title prevents counting both simplified and traditional spellings", () => {
  const resources = mapCatalogResources([
    {
      id: "grace",
      _type: "video",
      title: "奇异恩典 奇異恩典 Amazing Grace",
      titleChinese: "奇异恩典",
      titleEnglish: "Amazing Grace",
      collection: "chinese-worship",
      performer: "Example performer",
      duration: "3:08",
    },
    {
      id: "no-chinese",
      _type: "video",
      title: "English only",
      collection: "chinese-worship",
    },
  ]);
  assert.deepEqual(
    filterResources(resources, "", "", "", "4").map((r) => r.id),
    ["grace"],
  );
  assert.equal(filterResources(resources, "", "", "", "8").length, 0);
  assert.equal(filterResources(resources, "", "", "", "1–3").length, 0);
  assert.equal(
    filterResources(resources, "example performer", "", "", "")[0].id,
    "grace",
  );
  assert.equal(resources[0].duration, "3:08");
});


test("Study topics map and filter independently from song themes", () => {
  const resources = mapCatalogResources([
    { id: "prayer", _type: "topicalStudy", title: "Prayer guide", themes: [" prayer ", "Worship", "Prayer"] },
    { id: "bible", _type: "study", title: "Jonah", tags: ["bible", "Discipleship"] },
    { id: "marriage", _type: "study", title: "Marriage", themes: ["Marriage"] },
    { id: "generosity", _type: "topicalStudy", title: "Generosity", themes: ["Generosity"] },
    { id: "song", _type: "song", title: "Worship song", themes: ["Worship", "Prayer"] },
  ]);
  assert.deepEqual(resources[0].themes, ["Prayer"]);
  assert.deepEqual(resources[1].themes, ["Bible", "Discipleship"]);
  assert.deepEqual(resources[4].themes, ["Worship"]);
  for (const [topic, id] of [["Prayer", "prayer"], ["Bible", "bible"], ["Discipleship", "bible"], ["Marriage", "marriage"], ["Generosity", "generosity"], ["Worship", "song"]]) {
    assert.deepEqual(filterResources(resources, "", topic, "", "").map((r) => r.id), [id]);
  }
});
