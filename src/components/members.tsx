"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  MapPin,
  GraduationCap,
  Briefcase,
  Mail,
  Heart,
  MessageCircle,
  Globe2,
  Send,
  CheckCheck,
  Flag,
  Ban,
  Camera,
  ShieldCheck,
  Check,
  Users,
  Search,
  UserRound,
  Plus,
} from "lucide-react";
import type { Member, Profile } from "@/lib/types";
import { useCommunity } from "@/lib/community-store";
import { fullName, dayLabel } from "@/lib/utils";
import { isDemo } from "@/lib/supabase";
import { Avatar, PageTitle, SearchBox, Empty, Field, Confirm } from "./ui";
import { ReportModal } from "./discussions";
const MemberMap = dynamic(
  () => import("./member-map").then((m) => m.MemberMap),
  {
    ssr: false,
    loading: () => <div className="map-loading">Loading community map…</div>,
  },
);
function MemberCard({ member }: { member: Member }) {
  const { state, act, busy } = useCommunity();
  const [report, setReport] = useState(false),
    [block, setBlock] = useState(false);
  const own = member.id === state?.profile.id,
    saved = state?.contacts.includes(member.id);
  return (
    <>
      <article className="member-detail">
        <div className="member-cover" />
        <div className="member-detail-body">
          <Avatar member={member} size="large" />
          <h2>{fullName(member)}</h2>
          {member.city && (
            <span className="location">
              <MapPin size={15} />
              {[member.city, member.country].filter(Boolean).join(", ")}
            </span>
          )}
          <p className="member-bio">
            {member.bio || "Part of the CSMN community."}
          </p>
          <div className="member-facts">
            {member.email && (
              <div>
                <Mail />
                <span>
                  <small>Email</small>
                  <a href={`mailto:${member.email}`}>{member.email}</a>
                </span>
              </div>
            )}
            {member.hometown && (
              <div>
                <Globe2 />
                <span>
                  <small>Grew up in</small>
                  {member.hometown}
                </span>
              </div>
            )}
            {(member.study || member.university) && (
              <div>
                <GraduationCap />
                <span>
                  <small>Studies</small>
                  {member.study}
                  <small>{member.university}</small>
                </span>
              </div>
            )}
            {(member.job || member.company) && (
              <div>
                <Briefcase />
                <span>
                  <small>Work</small>
                  {member.job}
                  <small>{member.company}</small>
                </span>
              </div>
            )}
          </div>
          {!own ? (
            <>
              <div className="member-actions">
                <Link
                  className="button primary"
                  href={`/messages?member=${member.id}`}
                >
                  <MessageCircle size={16} />
                  Say hello
                </Link>
                <button
                  className={`button ${saved ? "soft" : ""}`}
                  disabled={busy}
                  onClick={() =>
                    void act(
                      "contact",
                      { id: member.id },
                      saved ? "Contact removed" : "Contact saved",
                    )
                  }
                >
                  <Heart size={16} fill={saved ? "currentColor" : "none"} />
                  {saved ? "Saved" : "Save contact"}
                </button>
              </div>
              <div className="member-secondary">
                <button onClick={() => setReport(true)}>
                  <Flag size={13} />
                  Report
                </button>
                <button onClick={() => setBlock(true)}>
                  <Ban size={13} />
                  {state?.blocks.includes(member.id) ? "Unblock" : "Block"}
                </button>
              </div>
            </>
          ) : (
            <Link className="button" href="/profile">
              Edit your profile
            </Link>
          )}
          <p className="privacy-note">
            <ShieldCheck size={14} />
            Only information this member chose to share is shown.
          </p>
        </div>
      </article>
      {report && (
        <ReportModal
          type="member"
          id={member.id}
          onClose={() => setReport(false)}
        />
      )}
      {block && (
        <Confirm
          title={`Block ${member.first_name}?`}
          body="You won’t be able to exchange new messages. You can unblock them in Settings."
          busy={busy}
          onClose={() => setBlock(false)}
          onConfirm={async () => {
            if (await act("block", { id: member.id }, "Block setting updated"))
              setBlock(false);
          }}
        />
      )}
    </>
  );
}
export function MembersView({ discover }: { discover: boolean }) {
  const { state } = useCommunity();
  const [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [view, setView] = useState<"map" | "list">("map");
  const members = useMemo(
    () =>
      state?.members.filter(
        (m) =>
          m.id !== state.profile.id &&
          !state.blocks.includes(m.id) &&
          (discover ? m.discoverable : state.contacts.includes(m.id)) &&
          `${fullName(m)} ${m.city || ""} ${m.country || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ) || [],
    [state, discover, query],
  );
  const member = members.find((m) => m.id === selected) || members[0];
  return (
    <>
      <PageTitle
        eyebrow={discover ? "A COMMUNITY WITHOUT BORDERS" : "FAMILIAR FACES"}
        title={
          discover
            ? "A little closer, wherever you are."
            : "Good people. Keep in touch."
        }
        description={
          discover
            ? "Find friends around the world who have chosen to share their city."
            : "Your saved contacts, and a conversation just a click away."
        }
        actions={
          <Link className="button" href={discover ? "/contacts" : "/discover"}>
            {discover ? <Heart size={17} /> : <Globe2 size={17} />}{" "}
            {discover ? "Saved contacts" : "Meet new contacts"}
          </Link>
        }
      />
      <div className="directory-toolbar">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search people or places"
        />
        <span className="muted small">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
        {discover && (
          <div className="segmented">
            <button
              className={view === "map" ? "selected" : ""}
              onClick={() => setView("map")}
            >
              <Globe2 size={15} />
              Map
            </button>
            <button
              className={view === "list" ? "selected" : ""}
              onClick={() => setView("list")}
            >
              <Users size={15} />
              List
            </button>
          </div>
        )}
      </div>
      {members.length ? (
        <div
          className={`card directory-layout ${discover && view === "map" ? "with-map" : ""}`}
        >
          <aside className="directory-list">
            {members.map((m) => (
              <button
                key={m.id}
                className={member?.id === m.id ? "selected" : ""}
                onClick={() => setSelected(m.id)}
              >
                <Avatar member={m} />
                <span>
                  <strong>{fullName(m)}</strong>
                  <small>
                    {m.city || "CSMN community"}
                    {m.country ? `, ${m.country}` : ""}
                  </small>
                </span>
              </button>
            ))}
          </aside>
          {discover && view === "map" && (
            <MemberMap members={members} onSelect={setSelected} />
          )}
          {member && <MemberCard member={member} />}
        </div>
      ) : (
        <Empty
          title={
            discover ? "No shared profiles found" : "Your people, in one place"
          }
        >
          <p>
            {discover
              ? "Try another name or city. Members appear here only when they opt into discovery."
              : "Meet the community and save a contact to find them here later."}
          </p>
          {!discover && (
            <Link className="button primary" href="/discover">
              Meet new contacts
            </Link>
          )}
        </Empty>
      )}
    </>
  );
}
export function MessagesView() {
  const { state, act, busy } = useCommunity(),
    params = useSearchParams();
  const [selected, setSelected] = useState(params.get("member") || ""),
    [query, setQuery] = useState(""),
    [body, setBody] = useState(""),
    [report, setReport] = useState<{ type: string; id: string } | null>(null),
    [block, setBlock] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (params.get("member")) setSelected(params.get("member")!);
  }, [params]);
  const uid = state?.profile.id;
  const people =
    state?.members.filter(
      (m) =>
        m.id !== uid &&
        !state.blocks.includes(m.id) &&
        (m.id === selected ||
          state.contacts.includes(m.id) ||
          state.messages.some((x) =>
            [x.recipient_id, x.sender_id].includes(m.id),
          )) &&
        fullName(m).toLowerCase().includes(query.toLowerCase()),
    ) || [];
  const member = people.find((m) => m.id === selected) || people[0];
  const messages =
    state?.messages.filter(
      (m) =>
        (m.sender_id === uid && m.recipient_id === member?.id) ||
        (m.recipient_id === uid && m.sender_id === member?.id),
    ) || [];
  const unread = messages.filter(
    (m) => m.recipient_id === uid && !m.read_at,
  ).length;
  useEffect(() => {
    if (member && unread && !busy) void act("read", { id: member.id });
  }, [member?.id, unread, busy]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, member?.id]);
  useEffect(() => setBody(""), [member?.id]);
  if (!state) return null;
  return (
    <>
      <PageTitle
        eyebrow="KEEP THE CONVERSATION GOING"
        title="A simple hello goes a long way."
        description="Your conversations with the people in your community."
        actions={
          <Link href="/discover" className="button">
            <Plus size={17} />
            Meet someone new
          </Link>
        }
      />
      <div className="card split-layout messages-layout">
        <aside className="split-sidebar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Search conversations"
          />
          <div className="sidebar-label">YOUR CONVERSATIONS</div>
          {people.map((m) => {
            const conversation = state.messages.filter((x) =>
                [x.sender_id, x.recipient_id].includes(m.id),
              ),
              last = conversation.at(-1),
              unread = conversation.filter(
                (x) => x.sender_id === m.id && !x.read_at,
              ).length;
            return (
              <button
                key={m.id}
                className={`conversation-preview ${member?.id === m.id ? "selected" : ""}`}
                onClick={() => setSelected(m.id)}
              >
                <Avatar member={m} />
                <span>
                  <strong>{fullName(m)}</strong>
                  <small>{last?.body || "Say hello…"}</small>
                </span>
                {unread > 0 && <span className="unread-badge">{unread}</span>}
              </button>
            );
          })}
          {!people.length && (
            <p className="small-empty">
              No conversations found. Start by meeting someone in the community.
            </p>
          )}
        </aside>
        <section className="chat-panel">
          {member ? (
            <>
              <div className="chat-heading">
                <Avatar member={member} />
                <div>
                  <h2>{fullName(member)}</h2>
                  <span>{member.city || "CSMN community"}</span>
                </div>
                <button
                  className="icon-button"
                  aria-label="Report member"
                  onClick={() => setReport({ type: "member", id: member.id })}
                >
                  <Flag size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Block member"
                  onClick={() => setBlock(true)}
                >
                  <Ban size={17} />
                </button>
              </div>
              <div className="chat-messages">
                <div className="conversation-start">
                  <MessageCircle size={24} />
                  <p>A little hello can be the start of something good.</p>
                  <small>
                    {isDemo
                      ? "Demo conversation — messages stay in your browser."
                      : "Only you and this member can access this conversation through the app."}
                  </small>
                </div>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`chat-message ${m.sender_id === uid ? "outgoing" : "incoming"}`}
                  >
                    <div className="chat-bubble">{m.body}</div>
                    <div className="chat-timestamp">
                      {dayLabel(m.created_at)} ·{" "}
                      {new Date(m.created_at).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {m.sender_id === uid && m.read_at && (
                        <CheckCheck size={13} aria-label="Read" />
                      )}
                      {m.sender_id !== uid && (
                        <button
                          aria-label="Report message"
                          onClick={() =>
                            setReport({ type: "message", id: m.id })
                          }
                        >
                          <Flag size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <form
                className="chat-compose"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await act("message", { id: member.id, body: body.trim() })
                  )
                    setBody("");
                }}
              >
                <textarea
                  aria-label="Your message"
                  placeholder={`Write to ${member.first_name}…`}
                  rows={1}
                  required
                  maxLength={4000}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <button
                  className="button primary"
                  disabled={busy || !body.trim()}
                  aria-label="Send message"
                >
                  <Send size={19} />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <Empty title="Make the first move">
              <p>Choose a conversation or find someone new to say hello to.</p>
              <Link className="button primary" href="/discover">
                Meet the community
              </Link>
            </Empty>
          )}
        </section>
      </div>
      {report && <ReportModal {...report} onClose={() => setReport(null)} />}
      {block && member && (
        <Confirm
          title={`Block ${member.first_name}?`}
          body="New messages between you will be blocked. You can undo this in Settings."
          busy={busy}
          onClose={() => setBlock(false)}
          onConfirm={async () => {
            if (await act("block", { id: member.id }, "Member blocked")) {
              setBlock(false);
              setSelected("");
            }
          }}
        />
      )}
    </>
  );
}
const cities = [
  {
    city: "Wageningen",
    country: "Netherlands",
    latitude: 51.9692,
    longitude: 5.6654,
  },
  {
    city: "Amsterdam",
    country: "Netherlands",
    latitude: 52.3676,
    longitude: 4.9041,
  },
  {
    city: "Utrecht",
    country: "Netherlands",
    latitude: 52.0907,
    longitude: 5.1214,
  },
  {
    city: "Rotterdam",
    country: "Netherlands",
    latitude: 51.9225,
    longitude: 4.4792,
  },
  {
    city: "Delft",
    country: "Netherlands",
    latitude: 52.0116,
    longitude: 4.3571,
  },
  {
    city: "Eindhoven",
    country: "Netherlands",
    latitude: 51.4416,
    longitude: 5.4697,
  },
  { city: "Paris", country: "France", latitude: 48.8566, longitude: 2.3522 },
  {
    city: "Zurich",
    country: "Switzerland",
    latitude: 47.3769,
    longitude: 8.5417,
  },
  {
    city: "London",
    country: "United Kingdom",
    latitude: 51.5072,
    longitude: -0.1276,
  },
  { city: "Beijing", country: "China", latitude: 39.9042, longitude: 116.4074 },
  {
    city: "Shanghai",
    country: "China",
    latitude: 31.2304,
    longitude: 121.4737,
  },
  {
    city: "Singapore",
    country: "Singapore",
    latitude: 1.3521,
    longitude: 103.8198,
  },
];
export function ProfileView() {
  const { state, act, busy, uploadAvatar } = useCommunity();
  const [form, setForm] = useState<Profile | null>(state?.profile || null),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    if (state && !form) setForm(state.profile);
  }, [state, form]);
  if (!state || !form) return null;
  const field = (key: keyof Profile, value: unknown) => {
    setForm({ ...form, [key]: value });
    setSaved(false);
  };
  const visibility = (key: string) => (
    <label className="visibility-control">
      <input
        type="checkbox"
        aria-label={`${key} shared with members`}
        checked={!!form.visibility[key]}
        onChange={(e) =>
          field("visibility", { ...form.visibility, [key]: e.target.checked })
        }
      />
      <span className="toggle-track" />
      <span>{form.visibility[key] ? "Shared with members" : "Private"}</span>
    </label>
  );
  return (
    <>
      <PageTitle
        eyebrow="YOUR LITTLE CORNER"
        title="A face. A story. You."
        description="Help your community get to know you. Share as much or as little as you like."
      />
      <div className="profile-layout">
        <aside className="card profile-aside">
          <Avatar
            member={{ ...form, avatar_url: state.profile.avatar_url }}
            size="large"
          />
          <h2>{fullName(form)}</h2>
          <p>{form.city || "CSMN community"}</p>
          <label className="button photo-upload">
            <Camera size={17} />
            Update photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadAvatar(f);
              }}
            />
          </label>
          <small>JPG, PNG, or WebP · up to 2 MB</small>
          <div className="profile-privacy">
            <ShieldCheck size={22} />
            <h3>You’re in control.</h3>
            <p>
              Your name and photo are visible to signed-in members. Use the
              switches to choose what else you share.
            </p>
            <p>
              Map locations are city centres, never your precise or live
              location.
            </p>
          </div>
        </aside>
        <form
          className="card profile-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const success = await act(
              "profile",
              {
                ...form,
                first_name: form.first_name.trim(),
                last_name: form.last_name.trim(),
                avatar_url: state.profile.avatar_url,
                avatar_path: state.profile.avatar_path,
              },
              "Your profile has been updated",
            );
            setSaved(success);
          }}
        >
          <section>
            <div className="section-label">
              <UserRound size={18} />
              <h2>The basics</h2>
              <span className="tag">Visible to members</span>
            </div>
            <div className="form-grid">
              <Field label="First name">
                <input
                  required
                  maxLength={80}
                  value={form.first_name}
                  onChange={(e) => field("first_name", e.target.value)}
                />
              </Field>
              <Field label="Last name">
                <input
                  required
                  maxLength={80}
                  value={form.last_name}
                  onChange={(e) => field("last_name", e.target.value)}
                />
              </Field>
            </div>
            <Field label="A little about you">
              <textarea
                rows={3}
                maxLength={500}
                value={form.bio}
                onChange={(e) => field("bio", e.target.value)}
                placeholder="What brings you joy? What would you like to share?"
              />
            </Field>
          </section>
          <section>
            <div className="section-label">
              <Mail size={18} />
              <h2>Contact email</h2>
              {visibility("email")}
            </div>
            <Field
              label="Email address"
              hint="This is your profile contact email. It does not change your sign-in email."
            >
              <input
                type="email"
                value={form.email}
                onChange={(e) => field("email", e.target.value)}
              />
            </Field>
          </section>
          <section>
            <div className="section-label">
              <Globe2 size={18} />
              <h2>Where you grew up</h2>
              {visibility("hometown")}
            </div>
            <Field label="City and country">
              <input
                value={form.hometown}
                maxLength={200}
                onChange={(e) => field("hometown", e.target.value)}
                placeholder="e.g. Shanghai, China"
              />
            </Field>
          </section>
          <section>
            <div className="section-label">
              <MapPin size={18} />
              <h2>Where you are now</h2>
              {visibility("location")}
            </div>
            <div className="form-grid">
              <Field label="City">
                <input
                  maxLength={120}
                  value={form.city}
                  onChange={(e) => {
                    setForm({
                      ...form,
                      city: e.target.value,
                      latitude: null,
                      longitude: null,
                    });
                    setSaved(false);
                  }}
                />
              </Field>
              <Field label="Country">
                <input
                  maxLength={120}
                  value={form.country}
                  onChange={(e) => {
                    setForm({
                      ...form,
                      country: e.target.value,
                      latitude: null,
                      longitude: null,
                    });
                    setSaved(false);
                  }}
                />
              </Field>
            </div>
            <Field
              label="Map city"
              hint="Choose a city centre for your map pin. Other cities can still be shown on your profile without a pin."
            >
              <select
                value={
                  cities.find(
                    (c) =>
                      c.latitude === form.latitude &&
                      c.longitude === form.longitude,
                  )?.city || ""
                }
                onChange={(e) => {
                  const c = cities.find((c) => c.city === e.target.value);
                  if (c) setForm({ ...form, ...c });
                  else setForm({ ...form, latitude: null, longitude: null });
                  setSaved(false);
                }}
              >
                <option value="">No map pin</option>
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}, {c.country}
                  </option>
                ))}
              </select>
            </Field>
            <label className="discovery-toggle">
              <input
                type="checkbox"
                checked={form.discoverable}
                onChange={(e) => field("discoverable", e.target.checked)}
              />
              <span>
                <strong>Let members discover my profile</strong>
                <small>
                  Appear in “Meet new contacts”. Your map pin appears only when
                  your location is also shared.
                </small>
              </span>
            </label>
          </section>
          <section>
            <div className="section-label">
              <GraduationCap size={18} />
              <h2>Your studies</h2>
              {visibility("education")}
            </div>
            <div className="form-grid">
              <Field label="What did you study?">
                <input
                  maxLength={200}
                  value={form.study}
                  onChange={(e) => field("study", e.target.value)}
                />
              </Field>
              <Field label="University">
                <input
                  maxLength={200}
                  value={form.university}
                  onChange={(e) => field("university", e.target.value)}
                />
              </Field>
            </div>
          </section>
          <section>
            <div className="section-label">
              <Briefcase size={18} />
              <h2>Your work</h2>
              {visibility("work")}
            </div>
            <div className="form-grid">
              <Field label="Job title">
                <input
                  maxLength={200}
                  value={form.job}
                  onChange={(e) => field("job", e.target.value)}
                />
              </Field>
              <Field label="Company">
                <input
                  maxLength={200}
                  value={form.company}
                  onChange={(e) => field("company", e.target.value)}
                />
              </Field>
            </div>
          </section>
          <div className="form-actions">
            <span className="muted small">
              {saved
                ? "All changes saved"
                : "Your information is yours to share."}
            </span>
            <button
              disabled={
                busy || !form.first_name.trim() || !form.last_name.trim()
              }
              className="button primary"
            >
              <Check size={17} />
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
