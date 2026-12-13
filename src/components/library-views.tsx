"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Music2,
  Heart,
  Plus,
  Clock3,
  BookOpen,
  ChevronLeft,
  FolderHeart,
  Download,
  Play,
  Trash2,
  Check,
  ExternalLink,
} from "lucide-react";
import type { Catalog, Resource } from "@/lib/types";
import { filterResources, mediaEmbed, safeUrl } from "@/lib/utils";
import { themes, studyThemes } from "@/lib/resource-themes";
import { useCommunity } from "@/lib/community-store";
import { Empty, SearchBox, Modal, Field, Confirm } from "./ui";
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
    [deleting, setDeleting] = useState(false),
    [showSaved, setShowSaved] = useState(false),
    [managing, setManaging] = useState<Resource | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const noun = kind === "song" ? "songs" : "studies",
    listNoun = kind === "song" ? "playlist" : "study list";
  const collections = state?.collections.filter((x) => x.kind === kind) || [];
  const savedCount =
    state?.saved.filter((item) => item.kind === kind).length || 0;
  const searchAllResources =
    savedOnly && Boolean(query.trim() || theme || letter || count);
  const restrictToSaved = savedOnly && !searchAllResources;
  const activeCollection =
    !searchAllResources && collections.some((c) => c.id === collection)
      ? collection
      : "";
  const showResults =
    !savedOnly || showSaved || Boolean(activeCollection) || searchAllResources;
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
    setShowSaved(false);
  };
  useEffect(() => {
    if (
      savedOnly &&
      (activeCollection || showSaved || theme || letter || count)
    ) {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [savedOnly, activeCollection, showSaved, theme, letter, count]);
  return (
    <>
      <div className="saved-library-toolbar browse-toolbar">
        <SearchBox
          value={query}
          onChange={(value) => {
            setQuery(value);
            setTheme("");
            setLetter("");
            setCount("");
            setCollection("");
            setShowSaved(false);
          }}
          placeholder={`Search all ${noun}…`}
        />
      </div>
      {savedOnly && (
        <section className="saved-collection-panel library-collections">
          <h2 className="saved-browse-heading">
            By {kind === "song" ? "Playlist" : "Study List"}
          </h2>
          <div className="saved-collection-grid">
            <button
              className={`saved-collection-tile all-saved-tile ${showSaved && !searchAllResources && !activeCollection ? "selected" : ""}`}
              aria-pressed={
                showSaved && !searchAllResources && !activeCollection
              }
              onClick={() => {
                clear();
                setShowSaved(true);
              }}
            >
              <strong>All saved {noun}</strong>
              <small>
                {savedCount} {savedCount === 1 ? kind : noun}
              </small>
            </button>
            {collections.map((c, i) => {
              const itemCount =
                state?.collectionItems.filter(
                  (item) => item.collection_id === c.id,
                ).length || 0;
              return (
                <button
                  key={c.id}
                  className={`saved-collection-tile collection-color-${i % 3} ${activeCollection === c.id ? "selected" : ""}`}
                  aria-pressed={activeCollection === c.id}
                  onClick={() => {
                    clear();
                    setCollection(c.id);
                  }}
                >
                  <strong>{c.name}</strong>
                  <small>
                    {itemCount} {itemCount === 1 ? kind : noun}
                  </small>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <section
        className="filter-panel saved-browse-filters library-browse-filters"
        aria-label="Library filters"
      >
        <div className="section-label">
          <h2 className="saved-browse-heading">By {kind === "study" ? "Topics" : "Themes"}</h2>
          {(theme || letter || count || query || collection) && (
            <button className="text-button" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
        <div className="theme-grid">
          {(kind === "study" ? studyThemes : themes).map((t, i) => (
            <button
              key={t}
              aria-pressed={theme === t}
              className={`theme theme-${i} ${theme === t ? "chosen" : ""}`}
              onClick={() => {
                setTheme(theme === t ? "" : t);
                setCollection("");
                setShowSaved(false);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="alphabet-row">
          <h2 className="saved-browse-heading">
            By Alphabet (English {kind === "song" ? "Songs" : "Studies"})
          </h2>
          <div>
            {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => (
              <button
                key={l}
                className={letter === l ? "chosen" : ""}
                aria-pressed={letter === l}
                onClick={() => {
                  setLetter(letter === l ? "" : l);
                  setCount("");
                  setCollection("");
                  setShowSaved(false);
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="alphabet-row">
          <h2 className="saved-browse-heading">
            By Character Count (Chinese {kind === "song" ? "Songs" : "Studies"})
          </h2>
          <div>
            {["1–3", "4", "5", "6", "7", "8", "9+"].map((n) => (
              <button
                key={n}
                className={count === n ? "chosen" : ""}
                aria-pressed={count === n}
                onClick={() => {
                  setCount(count === n ? "" : n);
                  setLetter("");
                  setCollection("");
                  setShowSaved(false);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </section>
      {showResults && (
        <section ref={resultsRef} className="card library-results">
          <div className="results-heading">
            <h2>
              {searchAllResources
                ? `All ${noun}${theme ? ` · ${theme}` : ""}`
                : activeCollection
                  ? collections.find((x) => x.id === activeCollection)?.name
                  : theme ||
                    `All ${restrictToSaved ? "saved " : ""}${noun}`}{" "}
              <span className="count-badge">{results.length}</span>
            </h2>
            {savedOnly && activeCollection && (
              <button
                className="text-button subtle"
                onClick={() => setDeleting(true)}
              >
                <Trash2 size={14} /> Delete {listNoun}
              </button>
            )}
          </div>
          {results.length ? (
            <div className="resource-table">
              <div className="resource-table-head">
                <span>{kind === "song" ? "SONG" : "STUDY"}</span>
                <span>{kind === "study" ? "TOPICS" : "THEMES"}</span>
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
                  <div className="resource-save-actions">
                    <button
                      className={`icon-button save-button ${state?.saved.some((s) => s.resource_id === r.id) ? "saved" : ""}`}
                      aria-label={`Choose ${kind === "song" ? "playlists" : "study lists"} for ${r.title}`}
                      disabled={busy}
                      onClick={async () => {
                        if (
                          !state?.saved.some((s) => s.resource_id === r.id) &&
                          !(await act("save", { id: r.id, kind }))
                        )
                          return;
                        setManaging(r);
                      }}
                    >
                      <Heart size={18} />
                    </button>
                  </div>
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
      )}
      {managing && (
        <ResourceSaveModal
          resource={managing}
          onClose={() => setManaging(null)}
        />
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
    lyricsLink = kind === "song" ? safeUrl(r.lyricsUrl) : undefined;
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
            disabled={busy}
            onClick={async () => {
              if (!saved && !(await act("save", { id, kind }))) return;
              if (state) setSaving(true);
              else await act("save", { id, kind });
            }}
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
        <ResourceSaveModal resource={r} onClose={() => setSaving(false)} />
      )}
    </>
  );
}

function ResourceSaveModal({
  resource: r,
  onClose,
}: {
  resource: Resource;
  onClose: () => void;
}) {
  const { state, act, busy } = useCommunity();
  const { id, kind } = r;
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [createError, setCreateError] = useState("");
  const createdCollection = useRef<string | null>(null);
  const disabled = busy || creatingBusy;
  const noun = kind === "song" ? "songs" : "studies";
  const listNoun = kind === "song" ? "playlist" : "study list";
  const listTitle = kind === "song" ? "Playlist" : "Study list";
  const listPlural = kind === "song" ? "playlists" : "study lists";
  const saved = state?.saved.some((item) => item.resource_id === id);
  const lists = state?.collections.filter((list) => list.kind === kind) || [];
  return (
    <Modal
      title={`${kind === "song" ? "Playlists" : "Study lists"} for “${r.title}”`}
      onClose={onClose}
    >
      {lists.map((l) => {
        const checked = state?.collectionItems.some(
          (x) => x.collection_id === l.id && x.resource_id === id,
        );
        return (
          <button
            key={l.id}
            disabled={disabled}
            className={`save-option ${checked ? "checked" : ""}`}
            aria-pressed={Boolean(checked)}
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
      {creating ? (
        <form
          className="new-collection-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (disabled || !name.trim()) return;
            setCreatingBusy(true);
            setCreateError("");
            try {
              const collectionId =
                createdCollection.current || crypto.randomUUID();
              if (!createdCollection.current) {
                if (
                  !(await act("collection", {
                    id: collectionId,
                    name: name.trim(),
                    kind,
                  }))
                ) {
                  setCreateError(
                    `Could not create the ${listNoun}. Please try again.`,
                  );
                  return;
                }
                createdCollection.current = collectionId;
              }
              if (
                !(await act(
                  "collectionItem",
                  { id, kind, collectionId },
                  `${listTitle} created and ${kind} added`,
                ))
              ) {
                setCreateError(
                  `The ${listNoun} was created, but the ${kind} could not be added. Try again to add it.`,
                );
                return;
              }
              createdCollection.current = null;
              setName("");
              setCreating(false);
            } finally {
              setCreatingBusy(false);
            }
          }}
        >
          <Field label={`${listTitle} name`}>
            <input
              autoFocus
              required
              maxLength={80}
              value={name}
              disabled={disabled || Boolean(createdCollection.current)}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Quiet mornings"
            />
          </Field>
          {createError && <p role="alert">{createError}</p>}
          <div className="form-actions">
            <button
              type="button"
              className="button"
              disabled={disabled}
              onClick={() => {
                setCreating(false);
                setName("");
                setCreateError("");
                createdCollection.current = null;
              }}
            >
              Cancel
            </button>
            <button
              className="button primary"
              disabled={disabled || !name.trim()}
            >
              {createdCollection.current
                ? `Retry adding ${kind}`
                : `Create ${listNoun} and add ${kind}`}
            </button>
          </div>
        </form>
      ) : (
        <button
          className="save-option"
          disabled={disabled}
          onClick={() => setCreating(true)}
        >
          <Plus size={19} />
          <span>New {listNoun}</span>
        </button>
      )}
      <div className="form-actions">
        {saved && (
          <button
            className="text-button subtle"
            disabled={disabled}
            onClick={async () => {
              if (
                await act(
                  "save",
                  { id, kind },
                  `${kind === "song" ? "Song" : "Study"} removed from saved ${noun} and ${listPlural}`,
                )
              )
                onClose();
            }}
          >
            Remove saved {kind}
          </button>
        )}
        <button
          className="button primary"
          disabled={disabled}
          onClick={onClose}
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
