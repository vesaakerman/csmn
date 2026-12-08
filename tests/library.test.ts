import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chineseCount,
  filterResources,
  mediaEmbed,
  safeUrl,
} from "../src/lib/utils";
import { demoResources } from "../src/lib/demo";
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
