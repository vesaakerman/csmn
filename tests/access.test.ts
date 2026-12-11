import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { blankProfile, initialDemo } from "../src/lib/demo";
const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222",
  eve = "33333333-3333-4333-8333-333333333333";
test("Database policies isolate private data and enforce membership, authorship, blocks, and reactions", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}',raw_app_meta_data jsonb default '{}',encrypted_password text);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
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
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/20261209181237_password_accounts.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/20261211104031_member_roles.sql", import.meta.url),
        "utf8",
      ),
    );
    const as = async (id: string) => {
      await db.exec(
        `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${id}',false);`,
      );
    };
    assert.deepEqual(
      (await db.query<{ role: string }>("select role from profiles")).rows.map(r => r.role),
      ["user", "user", "user"],
      "Existing accounts receive the user role",
    );
    await as(alice);
    await assert.rejects(
      db.query("update profiles set role='administrator' where id=$1", [alice]),
      /permission denied/,
    );
    await assert.rejects(
      db.query("update profiles set first_name='Forged',role='administrator' where id=$1", [alice]),
      /permission denied/,
    );
    await assert.rejects(
      db.query("update profiles set id=$1 where id=$2", [bob, alice]),
      /permission denied/,
    );
    // Normal profile fields still save, including privacy settings and photos.
    await db.query("update profiles set bio='Hello',avatar_path='avatar.webp',visibility=$1,discoverable=false where id=$2", [
      {email: false, hometown: false, location: false, education: false, work: false}, alice,
    ]);
    assert.equal((await db.query<{ bio: string }>("select bio from profiles")).rows[0].bio, "Hello");
    await db.exec("reset role");
    // Metadata supplied at signup must not grant an application role.
    await db.query("update auth.users set raw_user_meta_data=$1 where id=$2", [{role: "administrator"}, alice]);
    assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [alice])).rows[0].role, "user");
    await assert.rejects(db.exec("update profiles set role='owner'"), /invalid input value for enum/);
    await db.query("update profiles set role='administrator' where id=$1", [bob]);
    await as(bob);
    const administratorProfile = await db.query<{ id: string; role: string }>("select id,role from profiles");
    assert.deepEqual(administratorProfile.rows, [{id: bob, role: "administrator"}], "Administrators still read only their own private profile");
    await assert.rejects(
      db.query("update profiles set role='user' where id=$1", [bob]),
      /permission denied/,
    );
    await db.exec("reset role");
    // Defaults apply at account creation, while saved privacy choices survive.
    const sharingDefaults = await readFile(
      new URL(
        "../supabase/migrations/20261210184504_profile_sharing_defaults.sql",
        import.meta.url,
      ),
      "utf8",
    );
    const existingProfiles = (await db.query("select * from profiles order by id")).rows;
    await db.exec(sharingDefaults);
    assert.deepEqual(
      (await db.query("select * from profiles order by id")).rows,
      existingProfiles,
      "Changing defaults must not change existing profiles",
    );
    const newMember = "44444444-4444-4444-8444-444444444444";
    await db.query("insert into auth.users(id,email) values($1,$2)", [
      newMember, "new@private.test",
    ]);
    assert.equal((await db.query<{ role: string }>("select role from profiles where id=$1", [newMember])).rows[0].role, "user");
    assert.equal(blankProfile(newMember).role, "user");
    const newProfile = (await db.query<{
      visibility: Record<string, boolean>;
      discoverable: boolean;
    }>("select visibility,discoverable from profiles where id=$1", [newMember])).rows[0];
    const defaultVisibility = { email: true, hometown: true, location: true, education: true, work: true };
    assert.deepEqual(newProfile, { visibility: defaultVisibility, discoverable: true });
    assert.deepEqual(blankProfile(newMember).visibility, defaultVisibility);
    assert.equal(blankProfile(newMember).discoverable, true);
    assert.deepEqual(initialDemo().profile.visibility, defaultVisibility);
    assert.equal(initialDemo().profile.discoverable, true);
    await as(newMember);
    await db.exec(`update profiles set hometown='Shanghai',city='Amsterdam',country='Netherlands',latitude=52.3676,longitude=4.9041,study='Physics',university='Test University',job='Researcher',company='Test Company' where id='${newMember}'`);
    const directoryEntry = async () => (await db.query<{
      community_members: Record<string, unknown>;
    }>("select public.community_members()")).rows.find(
      r => r.community_members.id === newMember,
    )!.community_members;
    await as(alice);
    const visible = await directoryEntry();
    for (const key of ["email", "hometown", "city", "country", "latitude", "longitude", "study", "university", "job", "company"])
      assert(key in visible, `New profile shares ${key} with members`);
    assert.equal(visible.discoverable, true);
    await as(newMember);
    await db.exec(`update profiles set visibility='{"email":false,"hometown":false,"location":false,"education":false,"work":false}',discoverable=false where id='${newMember}'`);
    await db.exec("reset role");
    await db.exec(sharingDefaults);
    await as(alice);
    const hidden = await directoryEntry();
    for (const key of ["email", "hometown", "city", "country", "latitude", "longitude", "study", "university", "job", "company"])
      assert.equal(key in hidden, false, `Opted-out ${key} must stay private`);
    assert.equal(hidden.discoverable, false);
    await db.exec("reset role");
    await db.query("delete from auth.users where id=$1", [newMember]);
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
    // A password account cannot use private tables, storage, or definer RPCs
    // until Auth has successfully changed its initial password hash.
    const newcomer = "44444444-4444-4444-8444-444444444444";
    await db.exec(
      `reset role;insert into auth.users(id,email,encrypted_password) values('${newcomer}','new@private.test','test-initial-hash')`,
    );
    await as(newcomer);
    for (const table of [
      "profiles",
      "saved_items",
      "collections",
      "collection_items",
      "contacts",
      "registrations",
      "discussions",
      "replies",
      "reactions",
      "reply_reactions",
      "messages",
      "blocks",
      "reports",
    ])
      assert.equal(
        (await db.query(`select * from public.${table}`)).rows.length,
        0,
        `${table} blocked before password setup`,
      );
    assert.equal(
      (await db.query("select public.community_members()")).rows.length,
      0,
    );
    assert.equal(
      (
        await db.query<{ allowed: boolean }>(
          `select public.can_message('${alice}') as allowed`,
        )
      ).rows[0].allowed,
      false,
    );
    await assert.rejects(
      db.exec(`insert into saved_items values('${newcomer}','song-1','song')`),
    );
    await assert.rejects(
      db.exec(
        `insert into storage.objects(bucket_id,name) values('avatars','${newcomer}/photo.png')`,
      ),
    );
    assert.equal(
      (
        await db.query(
          "select * from storage.objects where bucket_id='avatars'",
        )
      ).rows.length,
      0,
    );
    await assert.rejects(
      db.exec(
        `update auth.users set raw_app_meta_data='{}' where id='${newcomer}'`,
      ),
    );
    // Changing user-editable metadata does not satisfy the requirement.
    await db.exec(
      `reset role;update auth.users set raw_user_meta_data='{"password_change_required":false}' where id='${newcomer}'`,
    );
    await as(newcomer);
    assert.equal((await db.query("select * from profiles")).rows.length, 0);
    await db.exec(
      `reset role;update auth.users set encrypted_password='test-member-hash' where id='${newcomer}'`,
    );
    await as(newcomer);
    assert.equal((await db.query("select * from profiles")).rows.length, 1);
    await db.exec(
      `insert into saved_items values('${newcomer}','song-1','song')`,
    );
    // Administrator resets use a new nonce, even if the previous reset was pending.
    for (const nonce of ["reset-1", "reset-2"]) {
      await db.exec(
        `reset role;update auth.users set encrypted_password='test-${nonce}-hash',raw_app_meta_data=raw_app_meta_data || '{"password_setup_id":"${nonce}"}' where id='${newcomer}'`,
      );
      await as(newcomer);
      assert.equal(
        (await db.query("select * from saved_items")).rows.length,
        0,
      );
    }
    await db.exec(
      `reset role;update auth.users set encrypted_password='test-final-hash' where id='${newcomer}'`,
    );
    await as(newcomer);
    assert.equal(
      (await db.query("select * from saved_items")).rows.length,
      1,
      "saved items survive a reset",
    );
    // The message-read RPC cannot bypass the setup gate either.
    await db.exec(
      `reset role;insert into public.messages(sender_id,recipient_id,body) values('${alice}','${newcomer}','Unread');update auth.users set raw_app_meta_data=raw_app_meta_data || '{"password_setup_id":"reset-3"}' where id='${newcomer}'`,
    );
    await as(newcomer);
    await db.exec(`select public.mark_messages_read('${alice}')`);
    await db.exec("reset role");
    assert.equal(
      (
        await db.query<{ read_at: string | null }>(
          `select read_at from messages where recipient_id='${newcomer}'`,
        )
      ).rows[0].read_at,
      null,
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
