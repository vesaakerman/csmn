import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { registrationsCsv } from "../src/lib/event-attendees";

const admin = "11111111-1111-4111-8111-111111111111";
const member = "22222222-2222-4222-8222-222222222222";
const other = "33333333-3333-4333-8333-333333333333";
test("Event attendee access is scoped, admin-only, current, and blocked until password setup", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}',encrypted_password text);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant all on storage.objects to authenticated;create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;`);

    for (const file of ["202612070001_community.sql", "20261209181237_password_accounts.sql", "20261211104031_member_roles.sql", "20261211162415_event_attendees.sql", "20261213130343_event_dietary_needs.sql"]) {
      const sql = await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), "utf8");
      await db.exec(sql.replace(/alter publication supabase_realtime[^;]+;/g, ""));
    }
    await db.exec(`insert into auth.users(id,email) values ('${admin}','admin@example.test'), ('${member}','member@example.test'), ('${other}','other@example.test');
      update public.profiles set role='administrator' where id='${admin}';
      update public.profiles set first_name='Member',last_name='Name',email='unverified@example.test',bio='Private biography' where id='${member}';
      insert into public.registrations(user_id,event_id) values ('${member}','event-one'),('${admin}','event-one'),('${other}','event-two');`);
    const as = async (id: string, role = "authenticated") => db.exec(`reset role; set role ${role}; select set_config('request.jwt.claim.sub','${id}',false);`);
    const list = async (id: string, details = true) => (await db.query<{ value: any }>("select public.admin_event_registrations($1,$2) as value", [id, details])).rows[0].value;
    await as("", "anon");
    await assert.rejects(list("event-one"), /permission denied/);
    await as(member);
    await assert.rejects(list("event-one"), /Administrator access required/);
    await assert.rejects(list("event-one", false), /Administrator access required/);
    await assert.rejects(db.query("select private.event_attendees('event-one',true)"), /Administrator access required/);
    await db.exec(`reset role;update auth.users set raw_user_meta_data='{"role":"administrator"}' where id='${member}';`);
    await as(member);
    await assert.rejects(list("event-one"), /Administrator access required/);
    await as(admin);
    const roster = await list("event-one");
    assert.equal(roster.total, 2);
    assert.equal(roster.attendees.length, 2);
    assert.ok(!roster.attendees.some((p: any) => p.user_id === other));
    const attendee = roster.attendees.find((p: any) => p.user_id === member);
    assert.equal(attendee.email, "member@example.test");
    assert.equal(attendee.first_name, "Member");
    assert.deepEqual(Object.keys(attendee).sort(), ["dietary_needs", "email", "first_name", "last_name", "registered_at", "user_id"]);
    assert.deepEqual(await list("event-one", false), { total: 2, attendees: [] });
    assert.deepEqual(await list("empty"), { total: 0, attendees: [] });
    assert.equal((await db.query("select * from public.profiles")).rows.length, 1);
    assert.equal((await db.query("select * from public.registrations")).rows.length, 1);
    await as(member);
    await db.exec(`update public.registrations set dietary_needs='Nut allergy' where event_id='event-one';`);
    await as(other);
    assert.equal((await db.query("select * from public.registrations where event_id='event-one'")).rows.length, 0);
    await db.exec(`update public.registrations set dietary_needs='Changed by someone else' where event_id='event-one';`);
    await assert.rejects(db.exec(`insert into public.registrations(user_id,event_id,dietary_needs) values ('${member}','forged','Vegan');`), /row-level security/);
    await as(admin);
    assert.equal((await list("event-one")).attendees.find((p: any) => p.user_id === member).dietary_needs, "Nut allergy");
    await as(member);
    await assert.rejects(db.query("update public.registrations set dietary_needs=$1 where event_id='event-one'", ["a".repeat(1001)]), /registrations_dietary_needs_length/);
    await db.exec(`update public.registrations set dietary_needs=null where event_id='event-one';`);
    await as(admin);
    assert.equal((await list("event-one")).attendees.find((p: any) => p.user_id === member).dietary_needs, null);
    await as(member);
    await db.exec(`delete from public.registrations where event_id='event-one';`);
    await as(admin);
    assert.equal((await list("event-one")).total, 1);
    await db.exec(`reset role;update auth.users set raw_app_meta_data='{"password_change_required":true}' where id='${admin}';`);
    await as(admin);
    await assert.rejects(list("event-one"), /Administrator access required/);
    await db.exec(`reset role;update auth.users set raw_app_meta_data='{}' where id='${admin}';update public.profiles set role='user' where id='${admin}';`);
    await as(admin);
    await assert.rejects(list("event-one"), /Administrator access required/);
  } finally { await db.close(); }
});

test("CSV preserves names and escapes spreadsheet formulas, commas and quotes", () => {
  const csv = registrationsCsv([{ user_id: "1", first_name: '=HYPERLINK("bad")', last_name: 'Chen, 王', email: 'member@example.test', registered_at: '2026-12-11T12:00:00Z', dietary_needs: '=formula,\nNo nuts' }]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes(`"'=HYPERLINK(""bad"")"`));
  assert.ok(csv.includes('"Chen, 王"'));
  assert.ok(csv.includes('"Dietary needs"'));
  assert.ok(csv.includes(`"'=formula,\nNo nuts"`));
  assert.ok(csv.includes('"2026-12-11T12:00:00.000Z"'));
  assert.equal(registrationsCsv([]).split("\r\n").length, 2);
});
