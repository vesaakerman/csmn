import { createClient } from "@sanity/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { mapCatalogEvents } from "../src/lib/catalog-events";

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
  if (projectId !== "pzf4qhex" || dataset !== "production") throw new Error("Unexpected project or dataset");
  const apply = process.argv.includes("--apply");
  const token = apply ? process.env.SANITY_API_WRITE_TOKEN : process.env.SANITY_API_READ_TOKEN;
  if (!token) throw new Error("Required Sanity token is missing");
  const client = createClient({ projectId, dataset, token, apiVersion: "2026-01-01", useCdn: false, perspective: "raw" });
  const docs = await client.fetch('*[_type == "discoverLifeDate"]');
  if (docs.some((d: any) => d._id.startsWith("drafts.") || d._id.startsWith("versions."))) throw new Error("Unpublished event edits exist; resolve them before backfilling");
  const plan = docs.map((doc: any) => {
    const event = mapCatalogEvents([{ ...doc, id: doc._id }])[0];
    if (!event) throw new Error("Invalid event date");
    const values: Record<string, string> = {};
    for (const key of ["title", "startsAt", "description", "location", "category"] as const) {
      if (!doc[key]) values[key] = event[key];
    }
    return { doc, values };
  }).filter((item: any) => Object.keys(item.values).length);
  console.log(JSON.stringify({ apply, updates: plan.map(({doc, values}: any) => ({ id: doc._id, ...values })) }));
  if (!apply || !plan.length) return;
  mkdirSync("backups/sanity", { recursive: true });
  writeFileSync(`backups/sanity/event-fields-${Date.now()}.json`, JSON.stringify(docs, null, 2), { mode: 0o600 });
  let transaction = client.transaction();
  for (const { doc, values } of plan) transaction = transaction.patch(doc._id, (patch) => patch.ifRevisionId(doc._rev).set(values));
  await transaction.commit();
  const after = await client.fetch('*[_type == "discoverLifeDate"]{_id,title,startsAt,endsAt}');
  console.log(JSON.stringify({ updated: plan.length, events: after }));
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
