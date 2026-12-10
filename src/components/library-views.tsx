"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Music2,
  Heart,
  Plus,
  Clock3,
  BookOpen,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  FolderHeart,
  Download,
  Play,
  Trash2,
  Check,
  ExternalLink,
} from "lucide-react";
import type { Catalog, Resource } from "@/lib/types";
import { themes, filterResources, mediaEmbed, safeUrl } from "@/lib/utils";
import { useCommunity } from "@/lib/community-store";
import { Empty, PageTitle, SearchBox, Modal, Field, Confirm } from "./ui";
export function LibraryView({
  catalog,
  kind,
  savedOnly,
}: {
  catalog: Catalog;
  kind: "song" | "study";
  savedOnly: boolean;
}) {
  const { state, act, busy } = useCommunity();
  const [query, setQuery] = useState(""),
    [theme, setTheme] = useState(""),
    [letter, setLetter] = useState(""),
    [count, setCount] = useState(""),
    [collection, setCollection] = useState(""),
    [create, setCreate] = useState(false),
    [name, setName] = useState(""),
    [deleting, setDeleting] = useState(false);
  const noun = kind === "song" ? "songs" : "studies",
    listNoun = kind === "song" ? "playlist" : "study list";
  const collections = state?.collections.filter((x) => x.kind === kind) || [];
  const searchAllSongs =
    savedOnly &&
    kind === "song" &&
    Boolean(query.trim() || theme || letter || count);
  const restrictToSaved = savedOnly && !searchAllSongs;
  const activeCollection = searchAllSongs ? "" : collection;
  const base = catalog.resources.filter(
    (r) =>
      r.kind === kind &&
      (!restrictToSaved || state?.saved.some((s) => s.resource_id === r.id)) &&
      (!activeCollection ||
        state?.collectionItems.some(
          (x) => x.collection_id === activeCollection && x.resource_id === r.id,
        )),
  );
  const results = filterResources(base, query, theme, letter, count);
  const clear = () => {
    setQuery("");
    setTheme("");
    setLetter("");
    setCount("");
    setCollection("");
  };
  return (
    <>
      <PageTitle
        eyebrow={kind === "song" ? "WORSHIP & REFLECTION" : "GROW IN FAITH"}
        title={
          savedOnly
            ? `Your saved ${noun}`
            : kind === "song"
              ? "A song for every season."
              : "Space to explore. Room to grow."
        }
        description={
          savedOnly
            ? `The ${noun} you love, together in one place.`
            : kind === "song"
              ? "Find words for your worship, comfort for your day, and something new to sing."
              : "Discover thoughtful studies for your quiet moments and shared conversations."
        }
        actions={
          <Link
            className="button"
            href={`/${noun}${savedOnly ? "" : "/saved"}`}
          >
            {savedOnly ? <Search size={17} /> : <Heart size={17} />}{" "}
            {savedOnly ? `Explore ${noun}` : `Saved ${noun}`}
          </Link>
        }
      />
      <div className="library-tabs">
        <Link className={!savedOnly ? "selected" : ""} href={`/${noun}`}>
          Explore {noun}
        </Link>
        <Link className={savedOnly ? "selected" : ""} href={`/${noun}/saved`}>
          Saved {noun}
          <span>{state?.saved.filter((x) => x.kind === kind).length || 0}</span>
        </Link>
      </div>
      {savedOnly && (
        <section className="collection-panel">
          <div className="section-label">
            <FolderHeart size={18} />
            <h2>Your {listNoun}s</h2>
            <button className="text-button" onClick={() => setCreate(true)}>
              <Plus size={16} />
              New {listNoun}
            </button>
          </div>
          <div className="chips">
            <button
              className={`chip ${!searchAllSongs && !collection ? "selected" : ""}`}
              onClick={() => {
                if (kind === "song") clear();
                else setCollection("");
              }}
            >
              All saved {noun}
            </button>
            {collections.map((c) => (
              <button
                key={c.id}
                className={`chip ${!searchAllSongs && collection === c.id ? "selected" : ""}`}
                onClick={() => {
                  if (kind === "song") clear();
                  setCollection(c.id);
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
          {activeCollection && (
            <button
              className="text-button subtle"
              onClick={() => setDeleting(true)}
            >
              <Trash2 size={14} />
              Delete {listNoun}
            </button>
          )}
        </section>
      )}
      <section className="filter-panel" aria-label="Library filters">
        <div className="section-label">
          <SlidersHorizontal size={17} />
          <h2>Find your {kind === "song" ? "next song" : "next study"}</h2>
          {(theme || letter || count || query || collection) && (
            <button className="text-button" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
        <div className="theme-grid">
          {themes.map((t, i) => (
            <button
              key={t}
              aria-pressed={theme === t}
              className={`theme theme-${i} ${theme === t ? "chosen" : ""}`}
              onClick={() => setTheme(theme === t ? "" : t)}
            >
              <span className="theme-symbol">
                {["♡", "✧", "❋", "⌁", "☼", "✦"][i]}
              </span>
              {t}
            </button>
          ))}
        </div>
        <div className="alphabet-row">
          <span>English · A–Z</span>
          <div>
            {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => (
              <button
                key={l}
                className={letter === l ? "chosen" : ""}
                aria-pressed={letter === l}
                onClick={() => {
                  setLetter(letter === l ? "" : l);
                  setCount("");
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="alphabet-row">
          <span>中文 · Character count</span>
          <div>
            {["1–3", "4", "5", "6", "7", "8", "9+"].map((n) => (
              <button
                key={n}
                className={count === n ? "chosen" : ""}
                aria-pressed={count === n}
                onClick={() => {
                  setCount(count === n ? "" : n);
                  setLetter("");
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="card library-results">
        <div className="results-heading">
          <h2>
            {searchAllSongs
              ? `All songs${theme ? ` · ${theme}` : ""}`
              : activeCollection
                ? collections.find((x) => x.id === activeCollection)?.name
                : theme || `All ${restrictToSaved ? "saved " : ""}${noun}`}{" "}
            <span className="count-badge">{results.length}</span>
          </h2>
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={`Search ${noun}, themes, or authors`}
          />
        </div>
        {results.length ? (
          <div className="resource-table">
            <div className="resource-table-head">
              <span>{kind === "song" ? "SONG" : "STUDY"}</span>
              <span>THEMES</span>
              <span>{kind === "song" ? "LENGTH" : "PLAN"}</span>
              <span>{kind === "song" ? "SONGWRITER" : "AUTHOR"}</span>
              <span />
            </div>
            {results.map((r, i) => (
              <div className="resource-row" key={r.id}>
                <Link
                  href={
                    (kind === "study" && safeUrl(r.fileUrl)) ||
                    `/${noun}/${encodeURIComponent(r.id)}`
                  }
                  target={
                    kind === "study" && safeUrl(r.fileUrl)
                      ? "_blank"
                      : undefined
                  }
                  rel={kind === "study" ? "noopener noreferrer" : undefined}
                  prefetch={kind === "study" ? false : undefined}
                  title={
                    kind === "study" && safeUrl(r.fileUrl)
                      ? "Open original file in a new tab"
                      : undefined
                  }
                  className="resource-name"
                >
                  <span className={`resource-icon tint-${i % 4}`}>
                    {kind === "song" ? (
                      <Music2 size={19} />
                    ) : (
                      <BookOpen size={19} />
                    )}
                  </span>
                  <span>
                    <strong>{r.title}</strong>
                    <small>{r.language === "zh" ? "中文" : "English"}</small>
                  </span>
                </Link>
                <span className="table-themes">
                  {r.themes.slice(0, 2).join(" · ")}
                </span>
                <span className="resource-length">
                  {kind === "song"
                    ? r.duration || "—"
                    : r.days
                      ? `${r.days} days`
                      : "Read"}
                </span>
                <span className="resource-author">{r.author || "—"}</span>
                <button
                  className={`icon-button save-button ${state?.saved.some((s) => s.resource_id === r.id) ? "saved" : ""}`}
                  aria-label={`${state?.saved.some((s) => s.resource_id === r.id) ? "Unsave" : "Save"} ${r.title}`}
                  disabled={busy}
                  onClick={() => void act("save", { id: r.id, kind })}
                >
                  <Heart size={18} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title={
              restrictToSaved && !state?.saved.some((s) => s.kind === kind)
                ? `Make this space yours`
                : "No matches just yet"
            }
          >
            <p>
              {restrictToSaved
                ? `Save a ${kind} with the heart button, or try different filters.`
                : "Try a different title, theme, or language filter."}
            </p>
            <button className="button" onClick={clear}>
              Clear filters
            </button>
          </Empty>
        )}
      </section>
      {create && (
        <Modal title={`Create a ${listNoun}`} onClose={() => setCreate(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await act(
                  "collection",
                  { name: name.trim(), kind },
                  `${kind === "song" ? "Playlist" : "Study list"} created`,
                )
              ) {
                setCreate(false);
                setName("");
              }
            }}
          >
            <Field label="Name">
              <input
                autoFocus
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Quiet mornings"
              />
            </Field>
            <div className="form-actions">
              <button
                type="button"
                className="button"
                onClick={() => setCreate(false)}
              >
                Cancel
              </button>
              <button
                disabled={busy || !name.trim()}
                className="button primary"
              >
                Create {listNoun}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Confirm
          title={`Delete this ${listNoun}?`}
          body={`Your saved ${noun} will remain in your library.`}
          busy={busy}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            if (
              await act("deleteCollection", { id: collection }, "List deleted")
            ) {
              setCollection("");
              setDeleting(false);
            }
          }}
        />
      )}
    </>
  );
}
export function ResourceView({
  catalog,
  id,
  kind,
}: {
  catalog: Catalog;
  id: string;
  kind: "song" | "study";
}) {
  const { state, act, busy } = useCommunity(),
    [saving, setSaving] = useState(false);
  const r = catalog.resources.find((r) => r.id === id && r.kind === kind),
    noun = kind === "song" ? "songs" : "studies";
  if (!r)
    return (
      <Empty title="This resource isn’t available">
        <Link href={`/${noun}`}>Back to {noun}</Link>
      </Empty>
    );
  const saved = state?.saved.some((x) => x.resource_id === id),
    embed = mediaEmbed(r.videoUrl),
    audio = safeUrl(r.audioUrl),
    file = safeUrl(r.fileUrl),
    lyricsLink = kind === "song" ? safeUrl(r.lyricsUrl) : undefined,
    lists = state?.collections.filter((x) => x.kind === kind) || [];
  return (
    <>
      <Link className="back-link" href={`/${noun}`}>
        <ChevronLeft size={16} />
        Explore {noun}
      </Link>
      <div className="resource-detail">
        <aside className="resource-summary">
          <div className={`cover-art ${kind === "study" ? "study-cover" : ""}`}>
            <div className="cover-orbit" />
            <span className="cover-label">
              CSMN {kind === "song" ? "WORSHIP" : "STUDIES"}
            </span>
            {kind === "song" ? (
              <Music2 size={56} strokeWidth={1} />
            ) : (
              <BookOpen size={56} strokeWidth={1} />
            )}
            <span className="cover-caption">
              {kind === "song"
                ? "A moment of worship"
                : "A little space to grow"}
            </span>
          </div>
          <div className="eyebrow">
            {r.language === "zh" ? "中文" : "ENGLISH"} ·{" "}
            {kind === "song" ? "SONG" : `${r.days || ""} DAY STUDY`}
          </div>
          <h1>{r.title}</h1>
          {r.author ? (
            <p className="author-line">
              {kind === "song" ? "Words & music" : "Created"} by{" "}
              <strong>{r.author}</strong>
            </p>
          ) : (
            <p className="muted small">
              Songwriter credits are not available yet.
            </p>
          )}
          {r.performer && (
            <p className="author-line">
              Performed by <strong>{r.performer}</strong>
            </p>
          )}
          <p>{r.description}</p>
          <div className="chips">
            {r.themes.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
          </div>
          <button
            className={`button ${saved ? "soft" : "primary"} full-width`}
            onClick={() =>
              state ? setSaving(true) : void act("save", { id, kind })
            }
          >
            <Heart size={17} fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved · manage lists" : `Save ${kind}`}
          </button>
          {audio && (
            <div className="media-block">
              <h3>Instrumental music</h3>
              <audio controls preload="none" src={audio}>
                Your browser does not support audio.
              </audio>
            </div>
          )}
          {embed && (
            <div className="media-block">
              <h3>Music video</h3>
              <iframe
                src={embed}
                title={`${r.title} video`}
                loading="lazy"
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
          {!audio && !embed && kind === "song" && (
            <p className="muted small">
              Audio and video will appear here when an editor adds licensed
              media.
            </p>
          )}
          {file && (
            <a
              className="button full-width"
              href={file}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download size={17} />
              Open original file
            </a>
          )}
        </aside>
        <article className="card reading-panel">
          <div className="section-label">
            <h2>{kind === "song" ? "Lyrics" : "Your study"}</h2>
            {r.duration && (
              <span className="muted small">
                <Clock3 size={14} />
                {r.duration}
              </span>
            )}
          </div>
          {kind === "study" && r.content ? (
            <div className="reading-text study-content">
              {r.content.split(/\n\s*\n/).map((block, i) => {
                const picture = block.match(
                  /^!\[([^\]]*)\]\((https:\/\/cdn\.sanity\.io\/images\/[^\s)]+)\)$/,
                );
                if (picture)
                  return (
                    <figure key={i}>
                      <img src={picture[2]} alt={picture[1]} loading="lazy" />
                    </figure>
                  );
                if (block.startsWith("## "))
                  return <h3 key={i}>{block.slice(3)}</h3>;
                return <p key={i}>{block}</p>;
              })}
            </div>
          ) : r.lyrics || r.content ? (
            <div className="reading-text">
              {(r.lyrics || r.content || "").split("\n\n").map((block, i) => (
                <section key={i}>
                  <h3>{block.split("\n")[0]}</h3>
                  <p>{block.split("\n").slice(1).join("\n")}</p>
                </section>
              ))}
            </div>
          ) : lyricsLink ? (
            <Empty title="Open the lyric source">
              <p>
                Open the lyrics on{" "}
                {new URL(lyricsLink).hostname.replace(/^www\./, "")} in a new
                tab.
              </p>
              <a
                className="button primary"
                href={lyricsLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={17} aria-hidden="true" />
                Open lyric source
              </a>
            </Empty>
          ) : (
            <Empty
              title={
                kind === "song"
                  ? "Lyrics are not available yet"
                  : file
                    ? "Open the study resource"
                    : "Study content is not available yet"
              }
            >
              <p>
                {kind === "song"
                  ? "An editor can add lyrics when the necessary permissions are in place."
                  : file
                    ? "Open the original file to read this study."
                    : "Please check back soon."}
              </p>
            </Empty>
          )}
          {lyricsLink && (r.lyrics || r.content) && (
            <a
              className="button secondary"
              href={lyricsLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={17} aria-hidden="true" />
              Open lyric source
            </a>
          )}
          <div className="reading-note">
            <BookOpen size={18} />
            <span>
              Take your time. Reflect, revisit, and share a thought with the
              community.
            </span>
          </div>
          <Link className="text-button" href="/discussions">
            Join a conversation
          </Link>
        </article>
      </div>
      {saving && (
        <Modal title={`Save “${r.title}”`} onClose={() => setSaving(false)}>
          <button
            disabled={busy}
            className={`save-option ${saved ? "checked" : ""}`}
            onClick={() => void act("save", { id, kind })}
          >
            <Heart size={19} />
            <span>All saved {noun}</span>
            {saved && <Check size={18} />}
          </button>
          {lists.map((l) => {
            const checked = state?.collectionItems.some(
              (x) => x.collection_id === l.id && x.resource_id === id,
            );
            return (
              <button
                key={l.id}
                disabled={busy}
                className={`save-option ${checked ? "checked" : ""}`}
                onClick={() =>
                  void act("collectionItem", {
                    id,
                    kind,
                    collectionId: l.id,
                    remove: checked,
                  })
                }
              >
                <FolderHeart size={19} />
                <span>{l.name}</span>
                {checked && <Check size={18} />}
              </button>
            );
          })}
          <p className="muted small">
            Create {kind === "song" ? "playlists" : "study lists"} from your
            saved {noun} page.
          </p>
          <div className="form-actions">
            <button className="button primary" onClick={() => setSaving(false)}>
              Done
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
