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

5. In Authentication → URL Configuration, set the production Site URL and allow the precise callback URLs:

   ```text
   http://127.0.0.1:3000/auth/callback
   https://YOUR_SITE.netlify.app/auth/callback
   https://YOUR_CUSTOM_DOMAIN/auth/callback
   ```

   Only add the deployed domains you actually use. The application uses the standard PKCE email-link flow. Open the link in the same browser in which it was requested.

6. Enable email authentication. Configure your own SMTP provider for production email delivery and the desired signup/rate-limit settings. The default development sender is not suitable for a community launch.
7. Restart the dev server after changing environment variables.

A profile is created automatically when a member signs up. A private profile is the default. Members can opt into discovery and share individual information groups. The contact email in their profile does not change their authentication email.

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
6. Open `/admin` and sign in with a Sanity editor account. Supabase member accounts do not grant editorial access. You can also use `npm run studio` with the same environment variables to run Studio separately.

### Existing document compatibility

| Existing type                                  | Behavior                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| `video` in English/Chinese worship collections | Appears as a song; supports the same song metadata fields as new songs              |
| `topicalStudy`                                 | Appears as a study with its uploaded file                                            |
| `chineseRecipe`, `discoverLifeDate`            | Preserved in Studio; no destructive migration                                        |
| New `song`                                     | Adds structured themes, language, author, lyrics, instrumental upload, and video URL |
| New `study`                                    | Adds themes, language, day count, readable study content, and optional resource file |
| New `communityEvent`                           | Event description, time, place, category; member registrations stay in Supabase      |

Published content is read at request time, so a Netlify rebuild webhook is not needed for each editorial change. Reload/navigate to see newly published material. Current page contents do not receive Sanity live-preview subscriptions. Content IDs are used for favourites; retain IDs when adapting content so existing saves remain valid.

The PDF’s existing songs are examples, not licensed media assets. Add authorised lyrics and music URLs in Studio. Avoid duplicate song documents when migrating worship videos.

### Song metadata and theme filters

In `/admin`, open an existing **Video** in an English/Chinese worship collection, or a new **Song**. Both now provide language, English and Chinese titles, theme checkboxes, songwriter and performer credits, recording duration, lyrics and instrumental audio. Use one Chinese title for the character-count filter. Themes can overlap; leave unknown credits blank.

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
| Sign-in link does not return         | Correct exact callback allowlist, same browser, current email link, SMTP delivery                                       |
| “Relation does not exist” on sign-in | Apply the supplied SQL migration to the same Supabase project used by the app                                           |
| Messages need manual reload          | Confirm migration added `messages`, `discussions`, `replies`, `reactions`, and `reply_reactions` to `supabase_realtime` |
| Map does not render                  | Allow WebGL and access to `tiles.openfreemap.org`; the list remains available without the map                           |
| Avatar upload fails                  | Image must be JPG, PNG, or WebP under 2 MB; verify the storage policies and bucket from the migration                   |
