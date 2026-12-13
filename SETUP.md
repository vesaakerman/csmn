# Connect CSMN to Supabase, Sanity, and Netlify

The application folder is `/Users/vesaakerman/Programming/csmn`. Edit `.env.local` in that folder; keep the existing values when adding settings. To start the development server from a new Terminal, run `cd /Users/vesaakerman/Programming/csmn` followed by `npm run dev`. To restart it, stop that server with Control+C first.

## 1. Supabase

1. Create a Supabase project. Select an appropriate European region for this community.
2. In the SQL editor, run the complete file `supabase/migrations/202612070001_community.sql` **once** against the new project. Alternatively, use the Supabase CLI migration workflow. It creates private member tables, safe directory access, avatar storage, and realtime subscriptions. Do not apply it blindly to a project with conflicting tables.
3. Open your Supabase project and click **Connect** at the top of the dashboard. Copy the **Project URL** (`https://YOUR_PROJECT.supabase.co`) and **publishable key** (`sb_publishable_...`) from the connection details. You can also find the publishable key under **Settings → API Keys**. See [Supabase’s connection instructions](https://supabase.com/docs/guides/api/creating-routes). Never put a service-role or secret key into a `NEXT_PUBLIC_` variable.
4. In `.env.local`, configure:

   ```dotenv
   NEXT_PUBLIC_DEMO_MODE=false
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
   ```

5. Run the complete `supabase/migrations/20261209181237_password_accounts.sql` **once**, after the original community migration. Do not rerun the original migration. This adds first-password-change enforcement for new password accounts, protecting private tables, avatars and directory/message RPCs. Existing content and accounts are preserved.
6. In **Authentication → Sign In / Providers**, keep the Email provider enabled and turn **Allow new users to sign up** off. Accounts are created by an administrator. Keep email confirmation protection enabled; the administrator explicitly confirms each account when creating it. Set the minimum password length to 12. Public signup must be disabled in Supabase itself, not just hidden in the app.
7. Under **Authentication → URL Configuration**, use the actual app URL (`http://127.0.0.1:3000` while testing). Password sign-in does not use email callbacks. Existing callback allowlist entries can remain for future use; only add domains where the new app is deployed.
8. Restart the dev server if you changed environment variables. No Resend account, SMTP setup, sending domain, or mailbox is required for password sign-in.

### Profile-sharing defaults

After the migrations above, run [`supabase/migrations/20261210184504_profile_sharing_defaults.sql`](supabase/migrations/20261210184504_profile_sharing_defaults.sql) in the Supabase SQL editor. This enables **Shared with members** for all five sharing groups (contact email, hometown, current location, education, and work) and **Let members discover my profile** for newly created accounts. Members can switch any of these off in Personal information.

This changes database defaults only; existing profiles keep their saved choices. It applies to accounts created afterward through either the dashboard or the administrator script. Map pins still require city coordinates and shared location. Fresh demo profiles use the same defaults; saved demo profiles keep their preferences.

### User and administrator roles

Run [`supabase/migrations/20261211104031_member_roles.sql`](supabase/migrations/20261211104031_member_roles.sql) once after the earlier migrations. It adds `role` to **Table Editor → public.profiles**, with two values: `user` and `administrator`. All existing and new accounts start as `user`; nobody is automatically promoted.

To appoint an administrator:

1. Find the account's user ID in **Authentication → Users**.
2. Open **Table Editor → profiles**, find the row with that `id`, and change `role` to `administrator`. Save it. Use the user ID to identify the account; the profile contact email can differ from its login email.
3. Refresh the CSMN application. The account menu (avatar at the top right) now includes **Backend**, which opens the embedded Sanity Studio at `/admin`.
4. Sign in to Sanity using an account that has access to this Sanity project/dataset. A CSMN administrator role does not create a Sanity account or grant Sanity permissions.

To remove backend access, set the role back to `user`. Every server request to `/admin` and its nested routes verifies the signed-in user and reads the current database role. Pending first-password-change accounts must complete setup first. Members cannot change roles through Personal information or the Data API, and administrators do not gain access to other members' private data. Role changes are a trusted project-owner operation in Supabase; they are not an in-app user-management feature.

The embedded backend requires live Supabase authentication; demo mode does not grant access. `npm run studio` remains available for running Sanity Studio separately, where Sanity controls access. Existing external Sanity Studio access is governed by Sanity's own project permissions.

### Administrator-created accounts

For a new member, open **Supabase → Authentication → Users → Add user → Create new user**. Enter their email address and a unique temporary password of at least 12 characters. Select the option to auto-confirm their email. Use **Create**, not **Invite** (invites send email). Confirm the person's identity and address before issuing credentials; this flow does not verify ownership by sending an email.

Give the member their temporary password privately. On the first login, the app requires them to choose a different password before they can use private community features. They can fill in their name/profile afterward. They can change their password again under **Settings → Password**. Supabase hashes passwords; the application does not store them in profiles or Sanity.

The first-change requirement is cleared by an Auth database trigger after a successful password hash change, not by a client-editable profile flag. Access policies check current protected Auth metadata rather than stale token claims. The migration is required before creating accounts.

### Administrator resets and optional account creation tool

Forgotten passwords are handled by an administrator, without email. The local tool also supports creating accounts with names included:

```sh
cd /Users/vesaakerman/Programming/csmn
npm run member:create
# For an existing account (including an old email-link account):
npm run member:reset
```

For this optional tool only, put a Supabase secret key (or legacy service-role key) in `.env.local` as `SUPABASE_ADMIN_KEY`. Find it in **Project Settings → API Keys**. This key is for a trusted administrator's computer; never prefix it with `NEXT_PUBLIC_`, put it in chat, or add it to Netlify. Ordinary app operation needs only the public publishable key.

The tool prompts for a member's email/name when creating, or their Supabase user ID when resetting. It hides password input and asks you to confirm the target before saving. Reset sets a fresh setup marker atomically with the temporary password, so the member must change it again. Use this reset tool instead of changing an existing user's password directly in the dashboard, which does not distinguish an administrator's temporary password from a member's chosen password. Existing saved content remains attached to the same user ID.

If a password change requires recent authentication, sign out and sign in again before trying it. Email recovery, email changes and optional security email notifications require SMTP if enabled later; they are not part of this password-only workflow. An administrator reset is not an emergency session-revocation tool: for a suspected compromised account, also revoke its sessions through Supabase.

### Activate and verify

The repository changes alone do not modify hosted Supabase settings or install the migration. After applying the SQL and disabling public signup:

1. Create a test member using an address you control and a temporary password.
2. Sign in at `/login`; confirm the password-change screen appears before community data loads.
3. Choose a different password, then complete the member profile and save a song.
4. Sign out. Confirm the temporary password no longer works and the new password does.
5. Use `member:reset` for that same user ID. Confirm another password change is required and saved content survives.

References: [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords), [administrator user creation](https://supabase.com/docs/reference/javascript/auth-admin-createuser), [password updates](https://supabase.com/docs/reference/javascript/auth-updateuser).

### Live verification with two accounts

- Sign in as Alice and Bob in separate browser sessions.
- Alice’s profile email and location must remain absent from Bob’s directory response until Alice shares them.
- Save a song and create a playlist as Alice. Bob must not see either private record.
- Send a message in each direction and verify delivery without reload, then read status.
- Block Alice as Bob; Alice’s next send must be rejected by the database.
- Upload a profile image as Alice; check it renders for signed-in members. The avatar bucket is private and the app uses expiring signed URLs.
- Create a discussion, reply, and reaction. Another member must not be able to delete or impersonate the author.
- Register for an event and cancel it. Verify the registration row changes.
- Submit a report, then review it in the dashboard. Other members must not see the report.

### Administrator event registration lists

After the password-account and member-role migrations, run `supabase/migrations/20261213130343_event_dietary_needs.sql` once in the Supabase SQL editor before deploying the dietary-needs update. It adds the nullable answer column and creates/updates the administrator registration-list functions, including for projects that already applied the earlier event-attendees SQL. Existing registrations are preserved. No extra API keys are needed.

In Sanity → Events, enable **Ask about dietary needs** on events where food is provided and publish the event. The question is off by default. Members can leave the answer blank, or edit it later under **Registered · manage**. Answers are event-specific, visible only to the member and administrators, included in the registration CSV, and deleted when the registration is cancelled. Turning the question off stops asking new registrants but preserves existing answers for organisers and their authors.

CSMN administrators see **View registrations (count)** on each event in the Events page, including past events when **Include past events** is selected. The dialog lists attendees’ names, account email addresses, and registration dates. It fetches current registrations when opened; **Refresh** reloads them, and **Download CSV** exports a fresh list. Cancellations disappear from subsequent reads. Account emails are used for contacting registrants; this does not change profile-sharing preferences elsewhere.

Access is checked both on the server and inside a narrowly scoped database function, using the current protected administrator role and password-setup status. The function only exposes event attendance details. Existing table policies still prevent general access to other members’ private data. A local database test verifies access denial, demotion, cancellations, and event isolation. Hosted migration application requires project database access.

## 2. Sanity — use your existing content

You can connect Sanity **before** creating Supabase and keep demo members enabled.

1. Open your existing CSMN project in Sanity Manage. Use its project ID and dataset name. Do not create a replacement dataset or run a content import.
2. Set:

   ```dotenv
   NEXT_PUBLIC_SANITY_PROJECT_ID=YOUR_EXISTING_PROJECT_ID
   NEXT_PUBLIC_SANITY_DATASET=production
   ```

3. If the dataset is private, create/use a **Viewer** token and set the server-only variable:

   ```dotenv
   SANITY_API_READ_TOKEN=YOUR_VIEWER_TOKEN
   ```

   The previous Astro variable was `SANITY_API_TOKEN`; this application intentionally uses `SANITY_API_READ_TOKEN`. Do not paste it in chat or prefix it with `NEXT_PUBLIC_`.

4. Add `http://127.0.0.1:3000` and the production origin to the project’s CORS allowlist for Studio, with credentials enabled. Add localhost:3333 only if running the optional separate Studio.
5. Restart the application and open `/songs` and `/studies`. The library will now read published Sanity data. A fetch failure displays an error instead of fictional replacements.
6. Sign in to CSMN with an account whose profile role is `administrator`, then choose **Backend** in the account menu (or open `/admin`). Sign in there with a Sanity editor account. Supabase administrator status does not itself grant Sanity editorial access. You can also use `npm run studio` with the same environment variables to run Studio separately.

### Existing document compatibility

| Existing type                                  | Behavior                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| `video` in English/Chinese worship collections | Appears as a song; supports the same song metadata fields as new songs              |
| `topicalStudy`                                 | Appears as a study with its uploaded file                                            |
| `chineseRecipe`                               | Preserved in Studio                                                                  |
| `discoverLifeDate`                             | Appears on the homepage and Events page, using the existing 18:00 start at CSMN Home   |
| New `song`                                     | Adds structured themes, language, author, lyrics, instrumental upload, and video URL |
| New `study`                                    | Adds themes, language, day count, readable study content, and optional resource file |
| New `communityEvent`                           | Event description, time, place, category; member registrations stay in Supabase      |

In Backend, **Songs** includes existing worship videos and new song documents; **Studies** includes existing topical studies and new study documents. **Events** includes both existing Discover Life evenings and community events. Create new events here and edit their title, beginning date/time, optional end date/time, description, location, and category. Time pickers and the website display Europe/Amsterdam time. End times must follow the beginning time. Existing document types and IDs remain intact, preserving registrations. The original Discover Life date is retained for compatibility with the previous website; the new site uses the editable beginning date/time.

Existing Discover Life entries were backfilled with their current title, 18:00 beginning time, CSMN Home location, and description using `scripts/backfill-event-fields.ts`. The script saves a local backup, checks for unpublished edits and concurrent changes, and fills only empty fields. End times are optional and remain unset until entered by an editor.

Published content is read at request time, so a Netlify rebuild webhook is not needed for each editorial change. Reload/navigate to see newly published material. Current page contents do not receive Sanity live-preview subscriptions. Content IDs are used for favourites; retain IDs when adapting content so existing saves remain valid.

The PDF’s existing songs are examples, not licensed media assets. Add authorised lyrics and music URLs in Studio. Avoid duplicate song documents when migrating worship videos.

### Song metadata and theme filters

In `/admin`, open **Songs** and select an existing song or create a new one. Both existing worship videos and new song documents provide language, English and Chinese titles, theme checkboxes, songwriter and performer credits, recording duration, lyrics and instrumental audio. Use one Chinese title for the character-count filter. Themes can overlap; leave unknown credits blank.

The December 2026 metadata plan covers 103 existing worship videos. It adds themes, language, English titles and the duration of each linked recording, plus Chinese titles and verified credits where available. Themes are editorial classifications. **Metadata sources** and **Metadata notes** retain the evidence and any uncertainty for editors; the full source list and notes stay in Studio. Lyrics and instrumental recordings need to be supplied separately with permission to share them.

When a song has no stored lyrics, **Official lyrics link** can direct readers to the artist or publisher's lyrics page in a new tab. English songs also recognize existing Hillsong lyrics URLs in Metadata sources, including “I Surrender.” Chinese songs need a link entered explicitly so an English page is not substituted for their lyrics. The application displays the link without copying the external lyrics into Sanity.

The maintenance script uses an additional Editor token named `SANITY_API_WRITE_TOKEN` in `.env.local`. This token is only used by the script; the application continues reading with the Viewer token. It is not needed in Netlify. Never give it a `NEXT_PUBLIC_` prefix.

From the application folder, run `npm run sanity:enrich-songs -- --dry-run` to review the prepared plan, then `npm run sanity:enrich-songs -- --apply` to save it. The script fills missing metadata, preserves existing nonempty fields and document IDs, aborts on unpublished drafts or concurrent changes, and writes before/after backups under the git-ignored `backups/sanity/` directory. Re-running it does not overwrite later editorial changes. The plan is in `scripts/data/song-metadata-2026-12-08.json`; it is not a general importer for future songs.

### Reading study resources directly

Study titles in the study library, saved studies and study lists open the original Sanity file in a new tab. PDFs normally display in the browser; PowerPoint files may download depending on the browser. A study without an attached file opens its detail page. Existing detail-page URLs remain available for the readable content below.

Both Topical study and Study support a **Study content / content** text field. Study pages show that content directly, with `##` headings, paragraphs and inline Sanity images written as `![description](https://cdn.sanity.io/images/...)`. The original resource remains available through **Open original file**. Imported illustration assets are also retained as references in the hidden `contentImages` field.

The seven existing studies have been prepared from their Sanity files. Text is used where it extracts reliably; scanned prayer pages and the illustrated Generosity slides use page images so no visual content is omitted. The bilingual resource separates each page's English and Chinese columns. Replacing a source PDF or PowerPoint does not automatically regenerate its readable content; update the content at the same time.

## 3. Netlify

1. Put this application in your Git repository and connect that repository to Netlify. It has not been pushed or deployed by this build task.
2. Use build command `npm run build`, publish directory `.next`, Node 22. The included `netlify.toml` provides these values. Netlify detects Next.js and applies its supported runtime adapter.
3. Configure the variables from `.env.example` in Netlify’s environment settings. Set `NEXT_PUBLIC_DEMO_MODE=false` for the real community. Public-prefixed values must be present at build time as well as runtime.
4. Keep `SANITY_API_READ_TOKEN` server-only and available to server functions. Do not commit `.env.local`.
5. Deploy to a preview URL first. Add that origin in Sanity and its auth callback in Supabase before testing sign-in.
6. Run the two-account checks above. Then use your final domain, update the two services’ URL settings, and deploy the same tested code.

## 4. Organiser operations

- Reports: Supabase → Table Editor → `reports`. Review the target and remove abusive discussions/replies or suspend an account as appropriate.
- Registrations: filter `registrations` by the Sanity event document ID. A privileged organiser can join `profiles` to obtain the attendee list. Ordinary members can only read their own registrations.
- Account deletion: Supabase → Authentication → Users. Removing a user cascades their private records and authored messages/posts. Remove their `avatars/<user-id>/` storage objects separately. This is intentionally not exposed to regular members as a privileged client operation.
- Backup: configure database backups and retain Sanity dataset exports before major migrations.

## Product decisions before public launch

Confirm the intended membership/signup policy, moderation contact, privacy wording, approved media rights, and which legacy pages remain public. The implementation uses signed-in-member visibility for names and shared fields, city-only map pins, and normal service-side access control for chat. It does not promise WhatsApp-style end-to-end encryption.

## Troubleshooting

| Symptom                              | Check                                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Demo members still appear            | Set `NEXT_PUBLIC_DEMO_MODE=false`, restart locally or rebuild Netlify                                                   |
| Live songs not appearing             | Sanity project ID, dataset, Viewer token, and published documents; general non-worship videos are not songs             |
| Password sign-in fails | Check the account exists, email is confirmed, Email provider is enabled, and credentials are correct. Contact the administrator for a reset. |
| “Relation does not exist” on sign-in | Apply the supplied SQL migration to the same Supabase project used by the app                                           |
| Messages need manual reload          | Confirm migration added `messages`, `discussions`, `replies`, `reactions`, and `reply_reactions` to `supabase_realtime` |
| Map does not render                  | Allow WebGL and access to `tiles.openfreemap.org`; the list remains available without the map                           |
| Avatar upload fails                  | Image must be JPG, PNG, or WebP under 2 MB; verify the storage policies and bucket from the migration                   |

### Worldwide city search

In **Profile → Where you are now**, use **Find a map city**, then **Find city**. Select the matching city/country and save the profile. Search by city name, then use the country and region in the results to distinguish places. Try the English spelling if a local-language name returns no results. Existing pins remain until a result is selected or the pin is removed. Editing the plain city/country fields clears the pin to avoid displaying mismatched coordinates.

The `/api/cities` endpoint calls [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api), using GeoNames populated-place records only. It sends the search text, not profile details or browser geolocation, and caches upstream results for 24 hours. No API key or database migration is needed. The map fits the shared pins automatically, including those outside Europe. Visibility still requires both discovery and location sharing.

The configured free service is for non-commercial use under [Open-Meteo’s terms](https://open-meteo.com/en/terms) and is rate-limited. Review the provider plan if this becomes a commercial service or traffic outgrows the free limits. Search failures leave the existing pin unchanged; a text-only profile remains usable. Attribution is shown by the search controls.
