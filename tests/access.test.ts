import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222",
  eve = "33333333-3333-4333-8333-333333333333";
test("Database policies isolate private data and enforce membership, authorship, blocks, and reactions", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant all on storage.objects to authenticated;create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;`);
    const sql = await readFile(
      new URL(
        "../supabase/migrations/202612070001_community.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await db.exec(
      sql.replace(/alter publication supabase_realtime[^;]+;/g, ""),
    );
    await db.exec(
      `insert into auth.users(id,email,raw_user_meta_data) values('${alice}','alice@private.test','{"first_name":"Alice","last_name":"Chen"}'),('${bob}','bob@private.test','{"first_name":"Bob"}'),('${eve}','eve@private.test','{"first_name":"Eve"}');`,
    );
    const as = async (id: string) => {
      await db.exec(
        `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id}',false);`,
      );
    };
    await as(alice);
    assert.equal(
      (await db.query("select * from public.profiles")).rows.length,
      1,
    );
    await db.exec(
      `update public.profiles set city='Amsterdam',latitude=52.3676,longitude=4.9041,discoverable=true where id='${alice}';insert into saved_items values('${alice}','song-1','song');insert into collections(id,user_id,name,kind) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${alice}','Private list','song');insert into collection_items values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${alice}','song-1');`,
    );
    await as(bob);
    assert.equal((await db.query("select * from saved_items")).rows.length, 0);
    assert.equal((await db.query("select * from collections")).rows.length, 0);
    assert.equal(
      (await db.query("select * from collection_items")).rows.length,
      0,
    );
    const directory = await db.query<{
      community_members: Record<string, unknown>;
    }>("select public.community_members()");
    const a = directory.rows.find(
      (r) => r.community_members.id === alice,
    )!.community_members;
    assert.equal(a.first_name, "Alice");
    for (const field of ["email", "city", "latitude", "longitude"])
      assert.equal(
        field in a,
        false,
        `private ${field} must not reach clients`,
      );
    await assert.rejects(
      db.exec(`insert into saved_items values('${alice}','stolen','song')`),
    );
    await assert.rejects(
      db.exec(
        `insert into collection_items values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','${bob}','song-1')`,
      ),
    );
    await as(alice);
    await db.exec(
      `update profiles set visibility='{"location":true}' where id='${alice}';insert into messages(id,sender_id,recipient_id,body) values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','${alice}','${bob}','A private hello');`,
    );
    await as(eve);
    assert.equal((await db.query("select * from messages")).rows.length, 0);
    await assert.rejects(
      db.exec(
        `insert into messages(sender_id,recipient_id,body) values('${alice}','${bob}','spoofed')`,
      ),
    );
    await as(bob);
    assert.equal((await db.query("select * from messages")).rows.length, 1);
    await assert.rejects(db.exec(`update messages set body='tampered'`));
    await db.exec(`select public.mark_messages_read('${alice}')`);
    assert.ok(
      (await db.query<{ read_at: string }>("select read_at from messages"))
        .rows[0].read_at,
    );
    const shared = (
      await db.query<{ community_members: Record<string, unknown> }>(
        "select public.community_members()",
      )
    ).rows.find((r) => r.community_members.id === alice)!.community_members;
    assert.equal(shared.city, "Amsterdam");
    assert.equal(shared.email, undefined);
    await db.exec(`insert into blocks values('${bob}','${alice}')`);
    await as(alice);
    await assert.rejects(
      db.exec(
        `insert into messages(sender_id,recipient_id,body) values('${alice}','${bob}','blocked')`,
      ),
    );
    await db.exec(
      `insert into discussions(id,author_id,title,body) values('cccccccc-cccc-4ccc-8ccc-cccccccccccc','${alice}','A thoughtful question','What do you think?')`,
    );
    await as(bob);
    await db.exec(
      `delete from discussions where id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'`,
    );
    assert.equal((await db.query("select * from discussions")).rows.length, 1);
    await assert.rejects(
      db.exec(
        `insert into replies(discussion_id,author_id,body) values('cccccccc-cccc-4ccc-8ccc-cccccccccccc','${alice}','spoofed reply')`,
      ),
    );
    await db.exec(
      `insert into replies(id,discussion_id,author_id,body) values('dddddddd-dddd-4ddd-8ddd-dddddddddddd','cccccccc-cccc-4ccc-8ccc-cccccccccccc','${bob}','My reply');insert into reactions values('cccccccc-cccc-4ccc-8ccc-cccccccccccc','${bob}');`,
    );
    await assert.rejects(
      db.exec(
        `insert into reactions values('cccccccc-cccc-4ccc-8ccc-cccccccccccc','${alice}')`,
      ),
    );
    await db.exec(
      `insert into reports(reporter_id,target_type,target_id,reason) values('${bob}','discussion','cccccccc-cccc-4ccc-8ccc-cccccccccccc','Please review this post')`,
    );
    await as(eve);
    assert.equal((await db.query("select * from reports")).rows.length, 0);
    await db.exec(
      `insert into storage.objects(bucket_id,name) values('avatars','${eve}/photo.png')`,
    );
    await assert.rejects(
      db.exec(
        `insert into storage.objects(bucket_id,name) values('avatars','${alice}/photo.png')`,
      ),
    );
    await db.exec(
      `reset role;set role anon;select set_config('request.jwt.claim.sub','',false)`,
    );
    await assert.rejects(db.exec("select * from messages"));
    await assert.rejects(db.exec("select * from profiles"));
    await assert.rejects(db.exec("select public.community_members()"));
  } finally {
    await db.close();
  }
});
