"use client";
import { useState } from "react";
import { EventRegistrationList } from "./event-registrations";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  MessageCircle,
  Music2,
  Heart,
  MapPin,
  Clock3,
  Check,
  Plus,
  Users,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import type { Catalog } from "@/lib/types";
import { useCommunity } from "@/lib/community-store";
import { fullName, dayLabel } from "@/lib/utils";
import { dailyVerse } from "@/lib/verses";
import { isDemo, isConfigured, supabase } from "@/lib/supabase";
import { Avatar, PageTitle, Empty, Field, Confirm } from "./ui";
export function HomeView({ catalog }: { catalog: Catalog }) {
  const { state } = useCommunity();
  const uid = state?.profile.id;
  const verse = dailyVerse();
  const messages =
    state?.messages
      .filter((m) => m.recipient_id === uid)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 3) || [];
  const events = catalog.events
    .filter((e) => new Date(e.startsAt) >= new Date())
    .slice(0, 2);
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
  }).format(new Date());
  return (
    <>
      <div className="home-heading">
        <div>
          <div className="eyebrow">A PLACE TO BELONG</div>
          <h1>
            {state
              ? `Welcome back${state.profile.first_name ? `, ${state.profile.first_name}` : ""}.`
              : "You’re welcome here."}
            <span className="welcome-sun">☀</span>
          </h1>
          <p>
            A little inspiration. A familiar face. Something to look forward to.
          </p>
        </div>
        <div className="today">
          <CalendarDays size={16} />
          {date}
        </div>
      </div>
      <div className="home-grid">
        <section className="verse-card">
          <div className="verse-top">
            <span className="eyebrow">
              <BookOpen size={16} /> A MOMENT IN THE WORD
            </span>
            <span className="verse-chip">Verse of the day</span>
          </div>
          <div className="quote-mark">“</div>
          <blockquote>{verse.english}</blockquote>
          <div className="verse-reference">
            {verse.reference.toUpperCase()} <span>· KJV</span>
          </div>
          <div className="verse-divider" />
          <p className="chinese-verse" lang="zh">
            {verse.chinese}
          </p>
          <span className="chinese-reference" lang="zh">
            {verse.chineseReference} · 和合本
          </span>
          <Link href="/bible" className="verse-link">
            Spend a moment in Scripture <BookOpen size={16} />
          </Link>
          <div className="verse-landscape" aria-hidden="true">
            <div />
            <div />
            <div />
          </div>
        </section>
        <div className="home-right">
          <section className="card home-messages">
            <div className="card-heading">
              <div>
                <MessageCircle size={19} />
                <h2>A little hello</h2>
                {messages.some((x) => !x.read_at) && (
                  <span className="unread-dot" />
                )}
              </div>
              <Link href="/messages">View messages</Link>
            </div>
            {messages.length ? (
              messages.slice(0, 2).map((m) => {
                const member = state?.members.find((x) => x.id === m.sender_id);
                return (
                  <Link
                    key={m.id}
                    href={`/messages?member=${m.sender_id}`}
                    className="message-preview"
                  >
                    <Avatar member={member} />
                    <span>
                      <strong>{fullName(member)}</strong>
                      <small>{m.body}</small>
                    </span>
                    <span className="message-date">
                      {dayLabel(m.created_at)}
                    </span>
                  </Link>
                );
              })
            ) : (
              <div className="small-empty">
                {state
                  ? "Your conversations will appear here."
                  : "Sign in to connect with the community."}
                <Link href={state ? "/discover" : "/login"}>
                  {state ? "Meet someone new" : "Sign in or join"}
                </Link>
              </div>
            )}
          </section>
          <section className="card home-events">
            <div className="card-heading">
              <div>
                <CalendarDays size={19} />
                <h2>Better, together</h2>
              </div>
              <Link href="/events">All events</Link>
            </div>
            {events.length ? (
              events.map((e) => (
                <Link
                  className="event-preview"
                  href={`/events?event=${e.id}`}
                  key={e.id}
                >
                  <span className="date-tile">
                    <small>
                      {new Date(e.startsAt).toLocaleDateString("en-GB", {
                        month: "short",
                        timeZone: "Europe/Amsterdam",
                      })}
                    </small>
                    <strong>
                      {new Date(e.startsAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        timeZone: "Europe/Amsterdam",
                      })}
                    </strong>
                  </span>
                  <span>
                    <small className="event-category">{e.category}</small>
                    <strong>{e.title}</strong>
                    <small>
                      <MapPin size={12} />
                      {e.location}
                    </small>
                  </span>
                </Link>
              ))
            ) : (
              <div className="small-empty">
                New gatherings will appear here soon.
              </div>
            )}
          </section>
        </div>
      </div>
      <div className="section-heading">
        <div>
          <span className="eyebrow">MAKE A LITTLE SPACE</span>
          <h2>Where will today take you?</h2>
        </div>
        <span className="muted">Explore at your own pace.</span>
      </div>
      <div className="explore-grid">
        <Link href="/songs" className="explore-card explore-blue">
          <span className="explore-icon">
            <Music2 />
          </span>
          <div>
            <h3>Find your next song</h3>
            <p>Worship, comfort, and words for every season.</p>
          </div>
          <span className="explore-cta">
            Explore songs <span>↗</span>
          </span>
        </Link>
        <Link href="/studies" className="explore-card explore-green">
          <span className="explore-icon">
            <BookOpen />
          </span>
          <div>
            <h3>Grow a little deeper</h3>
            <p>Thoughtful studies for life’s big and small questions.</p>
          </div>
          <span className="explore-cta">
            Discover studies <span>↗</span>
          </span>
        </Link>
        <Link href="/discover" className="explore-card explore-peach">
          <span className="explore-icon">
            <Users />
          </span>
          <div>
            <h3>You’re among friends</h3>
            <p>Meet familiar faces, wherever life takes you.</p>
          </div>
          <span className="explore-cta">
            Meet the community <span>↗</span>
          </span>
        </Link>
      </div>
      <section className="community-strip">
        <div className="stacked-avatars">
          {state?.members.slice(0, 4).map((m) => (
            <Avatar key={m.id} member={m} size="small" />
          ))}
        </div>
        <div>
          <strong>Different journeys. Shared hope.</strong>
          <p>
            A community of friendship and faith, in the Netherlands and beyond.
          </p>
        </div>
        <Link className="text-button" href="/discussions">
          Join the conversation
        </Link>
      </section>
    </>
  );
}
export function EventsView({
  catalog,
  registered,
}: {
  catalog: Catalog;
  registered: boolean;
}) {
  const { state, act, busy } = useCommunity();
  const [selected, setSelected] = useState<string | null>(null),
    [past, setPast] = useState(false);
  const events = catalog.events.filter(
    (e) =>
      (!registered || state?.registrations.includes(e.id)) &&
      (past || new Date(e.startsAt) >= new Date()),
  );
  const event = catalog.events.find((e) => e.id === selected),
    joined = selected ? state?.registrations.includes(selected) : false;
  return (
    <>
      <PageTitle
        eyebrow="SHARE LIFE TOGETHER"
        title={
          registered
            ? "Something to look forward to."
            : "Good company. Meaningful moments."
        }
        description="Gather around a table, explore somewhere new, or simply catch up."
        actions={
          <Link
            className="button"
            href={registered ? "/events" : "/events/registered"}
          >
            <CalendarDays size={17} />
            {registered ? "Explore events" : "My registrations"}
          </Link>
        }
      />
      <div className="library-tabs">
        <Link href="/events" className={!registered ? "selected" : ""}>
          Upcoming events
        </Link>
        <Link
          href="/events/registered"
          className={registered ? "selected" : ""}
        >
          Registered events
        </Link>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={past}
            onChange={(e) => setPast(e.target.checked)}
          />
          Include past events
        </label>
      </div>
      <div className="events-grid">
        {events.map((e, i) => {
          const isJoined = state?.registrations.includes(e.id),
            ended = new Date(e.startsAt) < new Date();
          return (
            <article className="card event-card" key={e.id}>
              <div className={`event-art event-art-${i % 3}`}>
                <span>{e.category}</span>
                <CalendarDays size={70} strokeWidth={1} />
                <span className="event-art-date">{dayLabel(e.startsAt)}</span>
              </div>
              <div className="event-body">
                <span className="eyebrow">{e.category}</span>
                <h2>{e.title}</h2>
                <p>{e.description}</p>
                <div className="event-meta">
                  <span>
                    <MapPin size={16} />
                    {e.location}
                  </span>
                  <span>
                    <Clock3 size={16} />
                    {new Intl.DateTimeFormat("en-GB", {
                      dateStyle: "long",
                      timeStyle: "short",
                      timeZone: "Europe/Amsterdam",
                    }).format(new Date(e.startsAt))}
                    {e.endsAt && (
                      <>
                        {" – "}
                        {new Intl.DateTimeFormat("en-GB", {
                          timeStyle: "short",
                          timeZone: "Europe/Amsterdam",
                        }).format(new Date(e.endsAt))}
                      </>
                    )}
                  </span>
                </div>
                <button
                  disabled={busy || ended}
                  className={`button full-width ${isJoined ? "soft" : "primary"}`}
                  onClick={() =>
                    state
                      ? setSelected(e.id)
                      : void act("register", { id: e.id })
                  }
                >
                  {isJoined ? <Check size={17} /> : <Plus size={17} />}{" "}
                  {ended
                    ? "Event ended"
                    : isJoined
                      ? "Registered · manage"
                      : "Join this event"}
                </button>
                {!isDemo && state?.profile.role === "administrator" && (
                  <EventRegistrationList key={`${e.id}-${state.profile.id}`} event={e} revision={state.registrations.join(",")} />
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!events.length && (
        <Empty
          title={
            registered
              ? "Your next gathering is waiting"
              : "No upcoming events yet"
          }
        >
          <p>
            {registered
              ? "Browse the upcoming events and find something you would enjoy."
              : "Check back soon for new gatherings."}
          </p>
          <Link className="button" href="/events">
            Explore events
          </Link>
        </Empty>
      )}
      {event && (
        <Confirm
          title={joined ? "Cancel your registration?" : `Join ${event.title}?`}
          body={
            joined
              ? "You can register again if your plans change."
              : `${dayLabel(event.startsAt)} · ${event.location}. ${isDemo ? "This is a demo registration; no organiser will be notified." : "Your registration will be saved to your account."}`
          }
          busy={busy}
          onClose={() => setSelected(null)}
          onConfirm={async () => {
            if (
              await act(
                "register",
                { id: event.id },
                joined ? "Registration cancelled" : "You’re registered",
              )
            )
              setSelected(null);
          }}
        />
      )}
    </>
  );
}
const oldBooks = [
  "Genesis",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Psalms",
  "Proverbs",
  "Ecclesiastes",
  "Song of Solomon",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
];
const newBooks = [
  "Matthew",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Romans",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation",
];
export function BibleView({ testament }: { testament: string }) {
  return <BibleReader key={testament} testament={testament} />;
}
function BibleReader({ testament }: { testament: string }) {
  const [selected, setSelected] = useState<string | null>(null),
    [chapter, setChapter] = useState(1),
    [version, setVersion] = useState("KJV");
  const books = testament === "new" ? newBooks : oldBooks;
  return (
    <>
      <PageTitle
        eyebrow="A MOMENT IN THE WORD"
        title="Read. Reflect. Return."
        description="Choose a book of the Bible and make a little space for Scripture."
      />
      <div className="library-tabs">
        <Link
          href="/bible/old"
          className={testament !== "new" ? "selected" : ""}
        >
          Old Testament
        </Link>
        <Link
          href="/bible/new"
          className={testament === "new" ? "selected" : ""}
        >
          New Testament
        </Link>
      </div>
      <div className="bible-layout">
        <section className="card bible-books">
          <h2>{testament === "new" ? "New" : "Old"} Testament</h2>
          <div>
            {books.map((b) => (
              <button
                key={b}
                className={selected === b ? "selected" : ""}
                onClick={() => {
                  setSelected(b);
                  setChapter(1);
                }}
              >
                {b}
              </button>
            ))}
          </div>
        </section>
        <section className="card reading-panel">
          <span className="eyebrow">SCRIPTURE READER</span>
          {selected ? (
            <>
              <h2>{selected}</h2>
              <div className="form-grid">
                <Field label="Chapter">
                  <input
                    type="number"
                    min="1"
                    max="150"
                    value={chapter}
                    onChange={(e) => setChapter(Number(e.target.value))}
                  />
                </Field>
                <Field label="Translation">
                  <select
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                  >
                    <option value="KJV">English · King James Version</option>
                    <option value="CUVS">中文 · 和合本（简体）</option>
                  </select>
                </Field>
              </div>
              <p className="muted">
                The full Bible opens on Bible Gateway in a new tab.
              </p>
              <a
                className="button primary"
                target="_blank"
                rel="noopener noreferrer"
                href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${selected} ${Math.max(1, Math.min(150, chapter || 1))}`)}&version=${version}`}
              >
                <BookOpen size={17} />
                Read this chapter <ExternalLink size={14} />
              </a>
              {selected === "Psalms" && chapter === 23 && version === "KJV" && (
                <div className="reading-text">
                  <section>
                    <h3>Psalm 23 · King James Version</h3>
                    <p>
                      The LORD is my shepherd; I shall not want.
                      <br />
                      <br />
                      He maketh me to lie down in green pastures: he leadeth me
                      beside the still waters.
                      <br />
                      <br />
                      He restoreth my soul: he leadeth me in the paths of
                      righteousness for his name’s sake.
                      <br />
                      <br />
                      Yea, though I walk through the valley of the shadow of
                      death, I will fear no evil: for thou art with me; thy rod
                      and thy staff they comfort me.
                      <br />
                      <br />
                      Thou preparest a table before me in the presence of mine
                      enemies: thou anointest my head with oil; my cup runneth
                      over.
                      <br />
                      <br />
                      Surely goodness and mercy shall follow me all the days of
                      my life: and I will dwell in the house of the LORD for
                      ever.
                    </p>
                  </section>
                </div>
              )}
            </>
          ) : (
            <>
              <h2>Choose a book</h2>
              <p className="muted">
                Select a book from the list, then choose a chapter to read.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
export function LoginView() {
  const { state, refresh } = useCommunity();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="auth-layout">
      <div className="auth-intro">
        <span className="eyebrow">WELCOME TO CSMN</span>
        <h1>
          A place to belong.
          <br />A faith to explore.
        </h1>
        <p>
          Connect with friends, discover something meaningful, and share life
          wherever you are.
        </p>
        <div className="auth-art">
          <Users size={96} strokeWidth={1} />
        </div>
      </div>
      <section className="card auth-card">
        <h2>{state ? "You’re already here." : "Welcome, friend."}</h2>
        {state ? (
          <>
            <p>You’re {isDemo ? "exploring as a demo member" : "signed in"}.</p>
            <Link className="button primary" href="/">
              Go to your home
            </Link>
          </>
        ) : !isConfigured ? (
          <>
            <p>
              Member sign-in is not connected yet. The project owner needs to
              configure Supabase using the included setup guide.
            </p>
            <Link href="/" className="button">
              Explore the library
            </Link>
          </>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const result = await supabase().auth.signInWithPassword({
                  email: email.trim(),
                  password,
                });
                if (result.error)
                  throw new Error(
                    "Could not sign in. Check your email and password, or contact your administrator.",
                  );
                setPassword("");
                await refresh();
              } catch (e) {
                setError(
                  e instanceof Error
                    ? e.message
                    : "Could not sign in. Please try again.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <p>
              Sign in with the email address and password provided by your
              administrator. On your first visit, you’ll choose your own
              password.
            </p>
            <Field label="Email address">
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password">
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}
            <button disabled={busy} className="button primary full-width">
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <p className="muted small">
              Need an account or forgot your password? Contact your CSMN
              administrator for a temporary password.
            </p>
          </form>
        )}
      </section>
    </div>
  );
}

export function ChangePasswordView({
  required = false,
  onPasswordChanged,
}: {
  required?: boolean;
  onPasswordChanged?: (userId: string) => void;
}) {
  const { refresh, logout, notify } = useCommunity();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  return (
    <section className="card auth-card">
      <h2>{required ? "Choose your own password" : "Change your password"}</h2>
      <p>
        {required
          ? "Replace your temporary password before continuing to the community."
          : "Choose a password you haven’t used before."}{" "}
        Use at least 12 characters.
      </p>
      {done ? (
        <>
          <p role="status">Your password has been changed.</p>
          <Link className="button" href="/settings">
            Back to settings
          </Link>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (password !== confirm) {
              setError("The passwords do not match.");
              return;
            }
            if (password.length < 12) {
              setError("Use at least 12 characters.");
              return;
            }
            setBusy(true);
            try {
              const result = await supabase().auth.updateUser({ password });
              if (result.error) throw result.error;
              // Read current metadata: the database clears the setup flag after a password change.
              const current = await supabase().auth.getUser();
              if (current.error) throw current.error;
              if (
                current.data.user?.app_metadata.password_change_required ===
                true
              )
                throw new Error(
                  "Your password changed, but account setup is still pending. Please contact your administrator.",
                );
              setPassword("");
              setConfirm("");
              setDone(true);
              if (current.data.user) onPasswordChanged?.(current.data.user.id);
              notify("Your password has been changed.");
              await refresh();
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Could not change your password. Please try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="New password">
            <input
              required
              minLength={12}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password">
            <input
              required
              minLength={12}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <button className="button primary full-width" disabled={busy}>
            {busy ? "Saving…" : "Save new password"}
          </button>
        </form>
      )}
      {required && (
        <button
          className="text-button"
          disabled={busy}
          onClick={() => void logout()}
        >
          Sign out
        </button>
      )}
    </section>
  );
}
export function SettingsView() {
  const { state, resetDemo, act, busy } = useCommunity(),
    [reset, setReset] = useState(false);
  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "csmn-account-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <PageTitle
        eyebrow="YOUR ACCOUNT"
        title="Make yourself at home."
        description="Manage your privacy and your experience in the community."
      />
      <div className="settings-grid">
        {!isDemo && (
          <section className="card settings-card">
            <ShieldCheck />
            <h2>Password</h2>
            <p>
              Change your account password. Contact your administrator if you
              need help recovering access.
            </p>
            <Link className="button" href="/change-password">
              Change password
            </Link>
          </section>
        )}
        <section className="card settings-card">
          <ShieldCheck />
          <h2>Privacy & visibility</h2>
          <p>
            Your profile is shared only with signed-in members. You decide which
            additional details they can see.
          </p>
          <Link className="button" href="/profile">
            Edit privacy settings
          </Link>
          <hr />
          <h3>Blocked members</h3>
          {state?.blocks.length ? (
            state.blocks.map((id) => (
              <div key={id} className="setting-row">
                <span>{fullName(state.members.find((x) => x.id === id))}</span>
                <button
                  disabled={busy}
                  className="text-button"
                  onClick={() => void act("block", { id }, "Member unblocked")}
                >
                  Unblock
                </button>
              </div>
            ))
          ) : (
            <p className="muted">You haven’t blocked anyone.</p>
          )}
        </section>
        <section className="card settings-card">
          <Users />
          <h2>Your information</h2>
          <p>
            Download the information currently available in your account,
            including your saved resources and conversations.
          </p>
          <button className="button" onClick={exportData}>
            Download account data
          </button>
          <p className="small muted">
            To request account deletion, contact the CSMN team. Organisers can
            remove your account through Supabase administration.
          </p>
        </section>
        {isDemo && (
          <section className="card settings-card">
            <RefreshCw />
            <h2>About this preview</h2>
            <p>
              This is a local interactive demo. All people, conversations, and
              events shown are sample data. Your changes stay in this browser
              and are not sent to anyone.
            </p>
            <p>
              Try saving a song, making a playlist, writing a message, or
              joining an event. Reset whenever you like.
            </p>
            <button className="button" onClick={() => setReset(true)}>
              Reset demo data
            </button>
          </section>
        )}
      </div>
      {reset && (
        <Confirm
          title="Reset the demo?"
          body="This removes your local demo changes and restores the sample community."
          onClose={() => setReset(false)}
          onConfirm={() => {
            resetDemo();
            setReset(false);
          }}
        />
      )}
    </>
  );
}
