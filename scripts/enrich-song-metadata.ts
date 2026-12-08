import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { createClient, type SanityDocument } from "@sanity/client";
import { themes } from "../src/lib/resource-themes";

type Update = { id: string; title: string; fields: Record<string, unknown> };
type Plan = { projectId: string; dataset: string; updates: Update[] };
const allowed = new Set([
  "language",
  "themes",
  "titleEnglish",
  "titleChinese",
  "author",
  "performer",
  "duration",
  "metadataSources",
  "metadataNotes",
]);
async function main() {
  const args = process.argv.slice(2);
  assert(
    args.every((arg) => ["--apply", "--dry-run"].includes(arg)),
    "Use --dry-run or --apply.",
  );
  const apply = args.includes("--apply");
  loadEnvConfig(process.cwd(), true);
  const plan: Plan = JSON.parse(
    await readFile(
      resolve("scripts/data/song-metadata-2026-12-08.json"),
      "utf8",
    ),
  );
  assert.equal(
    plan.projectId,
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    "Sanity project mismatch.",
  );
  assert.equal(
    plan.dataset,
    process.env.NEXT_PUBLIC_SANITY_DATASET,
    "Sanity dataset mismatch.",
  );
  assert.equal(
    new Set(plan.updates.map((row) => row.id)).size,
    plan.updates.length,
    "Duplicate document IDs.",
  );
  assert(
    process.env.SANITY_API_WRITE_TOKEN,
    "Add a server-only SANITY_API_WRITE_TOKEN to .env.local.",
  );
  for (const row of plan.updates) {
    assert(
      /^video\.(chinese|english)-worship\.[\w-]+$/.test(row.id),
      "Unexpected song ID.",
    );
    assert(
      Object.keys(row.fields).every((key) => allowed.has(key)),
      "Plan contains an unrelated field.",
    );
    assert(
      ["en", "zh"].includes(String(row.fields.language)),
      "Invalid language.",
    );
    assert(
      Array.isArray(row.fields.themes) &&
        row.fields.themes.length > 0 &&
        row.fields.themes.every((value) => themes.includes(value)),
      "Invalid themes.",
    );
    assert(
      /^(?:\d+:)?[0-5]?\d:[0-5]\d$/.test(String(row.fields.duration)),
      "Invalid duration.",
    );
    assert(
      Array.isArray(row.fields.metadataSources) &&
        row.fields.metadataSources.every(
          (value) =>
            typeof value === "string" && new URL(value).protocol === "https:",
        ),
      "Invalid source URL.",
    );
  }
  const client = createClient({
    projectId: plan.projectId,
    dataset: plan.dataset,
    apiVersion: "2026-01-01",
    useCdn: false,
    token: process.env.SANITY_API_WRITE_TOKEN,
    perspective: "raw",
  });
  const ids = plan.updates.map((row) => row.id);
  const documents = await client.fetch<SanityDocument[]>(
    "*[_id in $ids || _id in $drafts]",
    { ids, drafts: ids.map((id) => `drafts.${id}`) },
  );
  assert(
    !documents.some((doc) => doc._id.startsWith("drafts.")),
    "A song has an unpublished draft. Review it before applying this plan.",
  );
  assert.equal(
    documents.length,
    ids.length,
    "Some planned songs no longer exist.",
  );
  const before = new Map(documents.map((doc) => [doc._id, doc]));
  const patches: {
    patch: { id: string; ifRevisionID: string; set: Record<string, unknown> };
  }[] = [];
  let preservedFields = 0;
  for (const row of plan.updates) {
    const doc = before.get(row.id)!;
    assert(
      doc._type === "video" &&
        ["english-worship", "chinese-worship"].includes(String(doc.collection)),
      "Unexpected document type or collection.",
    );
    const set: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row.fields)) {
      const current = doc[key];
      if (JSON.stringify(current) === JSON.stringify(value)) continue;
      if (
        current == null ||
        current === "" ||
        (Array.isArray(current) && current.length === 0)
      )
        set[key] = value;
      else preservedFields++;
    }
    if (Object.keys(set).length)
      patches.push({ patch: { id: doc._id, ifRevisionID: doc._rev, set } });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = resolve("backups/sanity", `song-metadata-${stamp}`);
  await mkdir(backup, { recursive: true, mode: 0o700 });
  await writeFile(
    resolve(backup, "before.json"),
    JSON.stringify(documents, null, 2),
    { mode: 0o600 },
  );
  await writeFile(
    resolve(backup, "patches.json"),
    JSON.stringify(patches, null, 2),
    { mode: 0o600 },
  );
  console.log(
    JSON.stringify({
      mode: apply ? "apply" : "dry-run",
      documents: documents.length,
      patches: patches.length,
      preservedFields,
      backup,
    }),
  );
  if (patches.length) {
    await client.mutate(patches, { dryRun: true, returnDocuments: false });
    console.log("Sanity accepted the complete transaction in dry-run mode.");
    if (apply) {
      const result = await client.mutate(patches, {
        returnDocuments: false,
        visibility: "sync",
      });
      const after = await client.fetch<SanityDocument[]>("*[_id in $ids]", {
        ids,
      });
      assert.equal(after.length, documents.length);
      for (const doc of after) {
        const old = before.get(doc._id)!;
        const changed =
          patches.find((item) => item.patch.id === doc._id)?.patch.set || {};
        for (const [key, value] of Object.entries(changed))
          assert.deepEqual(
            doc[key],
            value,
            `${doc._id}: ${key} was not saved.`,
          );
        for (const key of new Set([...Object.keys(old), ...Object.keys(doc)])) {
          if (["_rev", "_updatedAt"].includes(key) || key in changed) continue;
          assert.deepEqual(
            doc[key],
            old[key],
            `${doc._id}: unrelated ${key} changed.`,
          );
        }
      }
      await writeFile(
        resolve(backup, "after.json"),
        JSON.stringify(after, null, 2),
        { mode: 0o600 },
      );
      await writeFile(
        resolve(backup, "result.json"),
        JSON.stringify(result, null, 2),
        { mode: 0o600 },
      );
      console.log(
        JSON.stringify({
          verified: after.length,
          themeCounts: Object.fromEntries(
            themes.map((theme) => [
              theme,
              after.filter(
                (doc) =>
                  Array.isArray(doc.themes) && doc.themes.includes(theme),
              ).length,
            ]),
          ),
        }),
      );
    }
  } else
    console.log(
      "All planned metadata is already present; no changes were made.",
    );
}
main().catch((error) => {
  console.error(
    "Song metadata update failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
