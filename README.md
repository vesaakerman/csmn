# CSMN Community

A Next.js / React application based on the 32-page “Website Idea_Draft” reference. Sanity manages editorial resources; Supabase manages member accounts and private data. Netlify runs the application.

## Run the preview

Use Node.js 22.12 or later (Node 22 LTS recommended).

```sh
cd /Users/vesaakerman/Programming/csmn
npm ci
npm run dev
```

The local `.env.local` already contains the configured service connections. Keep it when restarting or reinstalling dependencies. On a fresh checkout only, copy `.env.example` to `.env.local` and follow [SETUP.md](SETUP.md).

Open http://127.0.0.1:3000. The supplied example enables **demo mode**, with fictional member records and local-browser persistence. No messages, reports, or registrations are sent to real people in this mode. Settings → Reset demo data restores the samples.

This application lives in `/Users/vesaakerman/Programming/csmn`. The previous Astro application, including its local settings and Git history, is preserved at `/Users/vesaakerman/Programming/csmn-astro-backup-2026-12-08`. The new application retains the original repository history on branch `codex/community-redesign`; moving the local project does not deploy it to Netlify.

## What is implemented

| Area              | Behavior                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home              | Amsterdam-date daily verse (seven-day rotation), recent messages, upcoming events, links into the library                                         |
| Songs and studies | Search; theme, English initial, and Chinese-character-count filters; details; lyrics/content; secure video embeds; audio player; study-file links |
| Personal library  | Save/unsave resources; create/delete playlists and study lists; add/remove resources from lists                                                   |
| Profiles          | Names, photo upload, contact email, biography, hometown, current city, education, work; per-group sharing switches                                |
| Contacts          | Save/remove contacts, member discovery controls, interactive city map, profile detail, block/unblock and reporting                                  |
| Messages          | Direct text conversations, stored history, read indicators, realtime refresh, message/member reporting, basic rate limiting                       |
| Forum             | Topics, review-before-post confirmation, replies, reply-to links, name mentions as text, topic/reply reactions, deletion of own posts, reports    |
| Events            | Sanity-managed listings, register/cancel, personal registration list, past-event filter                                                           |
| Bible             | Old/New Testament book browser, chapter/translation selection, external full-text reading on Bible Gateway, Psalm 23 reading sample               |
| Account           | Administrator-created email/password accounts, required first password change, sign-out, private-avatar uploads, account-data download, blocked-member management                                            |
| Editing           | Administrator-only Sanity Studio at `/admin`, including legacy schemas alongside new song/study/event types                                                          |

## Connect real services

See [SETUP.md](SETUP.md) for Supabase, Sanity, Netlify, and launch checks.

**Sanity and member demo mode are independent.** Setting a Sanity project ID loads real published library content, even while `NEXT_PUBLIC_DEMO_MODE=true` keeps members and their actions local. Without a project ID, demo mode uses the sample library. Live mode never silently substitutes fictional content if Sanity fails.

No existing Sanity content has been imported, changed, or deleted. The application reads existing `video` documents in the `english-worship` and `chinese-worship` collections and existing `topicalStudy` documents. Existing Discover Life dates appear alongside community events on the homepage and Events page, retaining the old site’s 18:00 Amsterdam start at CSMN Home. Recipes remain available to editors outside the redesigned library. Old general videos are not mislabeled as songs. Legacy material can be enriched or adapted by editors later.

## Architecture

- `src/app`: App Router, auth callback, request-time catalog endpoint, embedded Studio.
- `src/components`: responsive screens, shared controls, modal dialogs, map.
- `src/lib/catalog.ts`: server-only Sanity query; private dataset token never reaches the browser.
- `src/lib/community-store.tsx`: Supabase adapter and a separate local demo adapter.
- `src/sanity/schemaTypes`: new editorial models and unchanged legacy schemas.
- `supabase/migrations/202612070001_community.sql`: tables, indexes, triggers, row-level policies, RPCs, avatar storage, realtime publication.
- `tests`: executable PostgreSQL permission tests using PGlite and library/media safety tests.

Private profile records can only be read by their owner. The `community_members()` database function returns only member-visible fields; a hidden field is omitted from the response, not hidden with CSS. “Public” in the reference is implemented as **visible to signed-in members**, not the open internet. Map coordinates are shared only when both discovery and location sharing are enabled.

## Checks

```sh
npm test
npm run typecheck
npm run build
npm start
```

The permission suite creates three test users in an isolated embedded PostgreSQL database and checks private profiles, collections, message visibility, blocked senders, forged authors, reports, and avatar upload ownership. It does not call a live Supabase project. A two-account live test is still required after setup to verify authentication, Storage, and Realtime against the actual hosted project.

## Current boundaries

- This is a responsive web application. There are no native mobile apps, push/email message notifications, voice/video calls, attachments in chat, or end-to-end encryption.
- Mentions are reply text, not notification subscriptions.
- Registrations are simple RSVPs; payments, capacity limits, waiting lists, and organiser emails are not included.
- Organisers review reports and registrations in the Supabase dashboard. There is no separate moderator dashboard yet. Account deletion is an organiser operation through Supabase Auth.
- The map uses OpenFreeMap tiles. Members can search cities worldwide through Open-Meteo / GeoNames and select a city-centre pin, or keep a text-only location. No device location is requested.
- Bible chapters open on Bible Gateway. Full licensed/offline Bible datasets are not bundled.
- Licensed audio/video and lyrics must be supplied by editors. Sample entries without media do not display a fake player. Two public-domain Amazing Grace verses are included as a text example.
- The member data adapter targets a small community and loads a snapshot of the accessible rows. Supabase’s configured maximum response size applies (normally 1,000 rows). Introduce cursor pagination and conversation-specific loading before substantial history accumulates.
- The visual design adapts the PDF to mobile and improves typography and spacing; it is not a pixel-for-pixel reproduction of the slide layouts.

The new application has not been deployed. Complete the live two-account checks and the remaining production setup before launch.
