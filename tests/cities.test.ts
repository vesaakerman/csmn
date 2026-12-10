import { test } from "node:test";
import assert from "node:assert/strict";
import { cityLocations } from "../src/lib/cities";

test("City results retain international names and disambiguation, excluding non-settlements and invalid coordinates", () => {
  const city = {
    id: 1,
    name: "Groningen",
    country: "Netherlands",
    admin1: "Groningen",
    latitude: 53.22,
    longitude: 6.56,
    feature_code: "PPLA",
  };
  const results = cityLocations({
    results: [
      city,
      city,
      {
        ...city,
        id: 2,
        name: "北京",
        country: "China",
        feature_code: "PPLC",
        latitude: 39.9,
        longitude: 116.4,
      },
      { ...city, id: 3, name: "Airport", feature_code: "AIRP" },
      { ...city, id: 4, latitude: 91 },
      { ...city, id: 5, longitude: NaN },
      { ...city, id: 6, country: null },
      null,
    ],
  });
  assert.deepEqual(
    results.map((r) => [r.city, r.country]),
    [
      ["Groningen", "Netherlands"],
      ["北京", "China"],
    ],
  );
  assert.equal(results[0].region, "Groningen");
  assert.equal(results[1].longitude, 116.4);
  assert.deepEqual(cityLocations({ results: null }), []);
  assert.deepEqual(cityLocations(null), []);
});
