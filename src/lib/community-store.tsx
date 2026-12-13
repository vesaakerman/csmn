"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CommunityState, Profile, Member } from "./types";
import { blankProfile, initialDemo } from "./demo";
import { isConfigured, isDemo, supabase } from "./supabase";
const KEY = "csmn-community-demo-v1";
type Action =
  | "save"
  | "collection"
  | "collectionItem"
  | "deleteCollection"
  | "contact"
  | "register"
  | "registrationDetails"
  | "profile"
  | "discussion"
  | "reply"
  | "reaction"
  | "replyReaction"
  | "message"
  | "read"
  | "block"
  | "report"
  | "deleteDiscussion"
  | "deleteReply";
type Args = Record<string, unknown>;
const emptyState = (id: string, email = ""): CommunityState => ({
  profile: blankProfile(id, email),
  members: [],
  saved: [],
  collections: [],
  collectionItems: [],
  contacts: [],
  registrations: [],
  discussions: [],
  replies: [],
  reactions: [],
  replyReactions: [],
  messages: [],
  blocks: [],
  reports: [],
});
function demoAction(
  state: CommunityState,
  action: Action,
  a: Args,
): CommunityState {
  const s = structuredClone(state),
    uid = s.profile.id,
    id = crypto.randomUUID(),
    now = new Date().toISOString();
  switch (action) {
    case "save":
      if (s.saved.some((x) => x.resource_id === a.id)) {
        s.saved = s.saved.filter((x) => x.resource_id !== a.id);
        s.collectionItems = s.collectionItems.filter(
          (x) => x.resource_id !== a.id,
        );
      } else
        s.saved.push({
          resource_id: String(a.id),
          kind: a.kind as "song" | "study",
        });
      break;
    case "collection":
      s.collections.push({
        id: typeof a.id === "string" ? a.id : id,
        name: String(a.name),
        kind: a.kind as "song" | "study",
      });
      break;
    case "deleteCollection":
      s.collections = s.collections.filter((x) => x.id !== a.id);
      s.collectionItems = s.collectionItems.filter(
        (x) => x.collection_id !== a.id,
      );
      break;
    case "collectionItem":
      if (a.remove)
        s.collectionItems = s.collectionItems.filter(
          (x) =>
            !(x.collection_id === a.collectionId && x.resource_id === a.id),
        );
      else {
        if (!s.saved.some((x) => x.resource_id === a.id))
          s.saved.push({
            resource_id: String(a.id),
            kind: a.kind as "song" | "study",
          });
        if (
          !s.collectionItems.some(
            (x) => x.collection_id === a.collectionId && x.resource_id === a.id,
          )
        )
          s.collectionItems.push({
            collection_id: String(a.collectionId),
            resource_id: String(a.id),
          });
      }
      break;
    case "contact":
      s.contacts = s.contacts.includes(String(a.id))
        ? s.contacts.filter((x) => x !== a.id)
        : [...s.contacts, String(a.id)];
      break;
    case "register": {
      const eventId = String(a.id);
      s.registrationDietaryNeeds ??= {};
      if (s.registrations.includes(eventId)) {
        s.registrations = s.registrations.filter((x) => x !== eventId);
        delete s.registrationDietaryNeeds[eventId];
      } else {
        s.registrations.push(eventId);
        s.registrationDietaryNeeds[eventId] = String(a.dietaryNeeds ?? "").trim();
      }
      break;
    }
    case "registrationDetails":
      if (s.registrations.includes(String(a.id))) {
        s.registrationDietaryNeeds ??= {};
        s.registrationDietaryNeeds[String(a.id)] = String(a.dietaryNeeds ?? "").trim();
      }
      break;
    case "profile":
      s.profile = {
        ...s.profile,
        ...a,
        id: uid,
        role: s.profile.role ?? "user",
      } as Profile;
      s.members = s.members.map((x) => (x.id === uid ? { ...s.profile } : x));
      break;
    case "discussion":
      s.discussions.unshift({
        id,
        author_id: uid,
        title: String(a.title),
        body: String(a.body),
        created_at: now,
      });
      break;
    case "reply":
      s.replies.push({
        id,
        discussion_id: String(a.discussionId),
        author_id: uid,
        body: String(a.body),
        parent_id: a.parentId ? String(a.parentId) : null,
        created_at: now,
      });
      break;
    case "reaction":
      s.reactions = s.reactions.some(
        (x) => x.discussion_id === a.id && x.user_id === uid,
      )
        ? s.reactions.filter(
            (x) => !(x.discussion_id === a.id && x.user_id === uid),
          )
        : [...s.reactions, { discussion_id: String(a.id), user_id: uid }];
      break;
    case "replyReaction":
      s.replyReactions = s.replyReactions.some(
        (x) => x.reply_id === a.id && x.user_id === uid,
      )
        ? s.replyReactions.filter(
            (x) => !(x.reply_id === a.id && x.user_id === uid),
          )
        : [...s.replyReactions, { reply_id: String(a.id), user_id: uid }];
      break;
    case "message":
      if (s.blocks.includes(String(a.id)))
        throw new Error("Unblock this member before sending a message.");
      s.messages.push({
        id,
        sender_id: uid,
        recipient_id: String(a.id),
        body: String(a.body),
        created_at: now,
        read_at: null,
      });
      break;
    case "read":
      s.messages = s.messages.map((x) =>
        x.sender_id === a.id && x.recipient_id === uid
          ? { ...x, read_at: now }
          : x,
      );
      break;
    case "block":
      s.blocks = s.blocks.includes(String(a.id))
        ? s.blocks.filter((x) => x !== a.id)
        : [...s.blocks, String(a.id)];
      break;
    case "deleteDiscussion":
      s.discussions = s.discussions.filter(
        (x) => !(x.id === a.id && x.author_id === uid),
      );
      s.replies = s.replies.filter((x) => x.discussion_id !== a.id);
      break;
    case "deleteReply": {
      const ids = new Set<string>();
      if (s.replies.some((x) => x.id === a.id && x.author_id === uid))
        ids.add(String(a.id));
      let changed = true;
      while (changed) {
        changed = false;
        for (const r of s.replies)
          if (r.parent_id && ids.has(r.parent_id) && !ids.has(r.id)) {
            ids.add(r.id);
            changed = true;
          }
      }
      s.replies = s.replies.filter((x) => !ids.has(x.id));
      s.replyReactions = s.replyReactions.filter((x) => !ids.has(x.reply_id));
      break;
    }
    case "report":
      s.reports.push({
        id,
        target_type: String(a.type),
        target_id: String(a.id),
        reason: String(a.reason),
      });
      break;
  }
  return s;
}
async function loadLive(id: string, email: string) {
  const db = supabase();
  const queries = [
    db.from("profiles").select("*").eq("id", id).single(),
    db.rpc("community_members"),
    db.from("saved_items").select("*"),
    db.from("collections").select("*"),
    db.from("collection_items").select("*"),
    db.from("contacts").select("*"),
    db.from("registrations").select("*"),
    db
      .from("discussions")
      .select("*")
      .order("created_at", { ascending: false }),
    db.from("replies").select("*").order("created_at"),
    db.from("reactions").select("*"),
    db.from("messages").select("*").order("created_at"),
    db.from("blocks").select("*"),
    db.from("reply_reactions").select("*"),
    db.from("reports").select("id,target_type,target_id,reason"),
  ];
  const results = await Promise.all(queries);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  const data = results.map((r) => r.data);
  const profile = (data[0] || blankProfile(id, email)) as unknown as Profile;
  const members = (data[1] || []) as unknown as Member[];
  // Only signed-in clients can request avatar URLs. Paths are not public URLs.
  await Promise.all(
    [profile, ...members].map(async (m) => {
      if (m.avatar_path) {
        const r = await db.storage
          .from("avatars")
          .createSignedUrl(m.avatar_path, 3600);
        m.avatar_url = r.data?.signedUrl || null;
      }
    }),
  );
  return {
    profile,
    members,
    saved: data[2],
    collections: data[3],
    collectionItems: data[4],
    contacts: (data[5] || []).map((x: { contact_id: string }) => x.contact_id),
    registrations: (data[6] || []).map((x: { event_id: string }) => x.event_id),
    registrationDietaryNeeds: Object.fromEntries((data[6] || []).map(
      (x: { event_id: string; dietary_needs?: string | null }) => [x.event_id, x.dietary_needs || ""],
    )),
    discussions: data[7],
    replies: data[8],
    reactions: data[9],
    messages: data[10],
    blocks: (data[11] || []).map((x: { blocked_id: string }) => x.blocked_id),
    replyReactions: data[12],
    reports: data[13],
  } as CommunityState;
}
async function liveAction(s: CommunityState, action: Action, a: Args) {
  const db = supabase(),
    uid = s.profile.id;
  let result;
  const toggle = async (
    table: string,
    match: Record<string, unknown>,
    exists: boolean,
  ) =>
    exists
      ? db.from(table).delete().match(match)
      : db.from(table).insert(match);
  switch (action) {
    case "save":
      result = s.saved.some((x) => x.resource_id === a.id)
        ? await db
            .from("saved_items")
            .delete()
            .match({ user_id: uid, resource_id: a.id })
        : await db
            .from("saved_items")
            .insert({ user_id: uid, resource_id: a.id, kind: a.kind });
      break;
    case "collection":
      result = await db
        .from("collections")
        .insert({
          ...(typeof a.id === "string" ? { id: a.id } : {}),
          user_id: uid,
          name: a.name,
          kind: a.kind,
        });
      break;
    case "deleteCollection":
      result = await db.from("collections").delete().eq("id", a.id);
      break;
    case "collectionItem":
      if (a.remove)
        result = await db
          .from("collection_items")
          .delete()
          .match({ collection_id: a.collectionId, resource_id: a.id });
      else {
        const saved = await db
          .from("saved_items")
          .upsert({ user_id: uid, resource_id: a.id, kind: a.kind });
        if (saved.error) throw new Error(saved.error.message);
        result = await db.from("collection_items").upsert({
          user_id: uid,
          collection_id: a.collectionId,
          resource_id: a.id,
        });
      }
      break;
    case "contact":
      result = await toggle(
        "contacts",
        { user_id: uid, contact_id: a.id },
        s.contacts.includes(String(a.id)),
      );
      break;
    case "register":
      result = s.registrations.includes(String(a.id))
        ? await db.from("registrations").delete().match({ user_id: uid, event_id: a.id })
        : await db.from("registrations").insert({
            user_id: uid, event_id: a.id,
            ...(a.dietaryNeeds !== undefined ? { dietary_needs: String(a.dietaryNeeds).trim() || null } : {}),
          });
      break;
    case "registrationDetails":
      result = await db.from("registrations")
        .update({ dietary_needs: String(a.dietaryNeeds ?? "").trim() || null })
        .match({ user_id: uid, event_id: a.id }).select("event_id").single();
      break;
    case "profile": {
      const allowed = [
        "first_name",
        "last_name",
        "bio",
        "email",
        "hometown",
        "city",
        "country",
        "latitude",
        "longitude",
        "study",
        "university",
        "job",
        "company",
        "visibility",
        "discoverable",
        "avatar_path",
      ];
      result = await db
        .from("profiles")
        .update(
          Object.fromEntries(
            Object.entries(a).filter(([k]) => allowed.includes(k)),
          ),
        )
        .eq("id", uid);
      break;
    }
    case "discussion":
      result = await db
        .from("discussions")
        .insert({ author_id: uid, title: a.title, body: a.body });
      break;
    case "reply":
      result = await db.from("replies").insert({
        author_id: uid,
        discussion_id: a.discussionId,
        body: a.body,
        parent_id: a.parentId || null,
      });
      break;
    case "reaction":
      result = await toggle(
        "reactions",
        { user_id: uid, discussion_id: a.id },
        s.reactions.some((x) => x.discussion_id === a.id && x.user_id === uid),
      );
      break;
    case "replyReaction":
      result = await toggle(
        "reply_reactions",
        { user_id: uid, reply_id: a.id },
        s.replyReactions.some((x) => x.reply_id === a.id && x.user_id === uid),
      );
      break;
    case "message":
      result = await db
        .from("messages")
        .insert({ sender_id: uid, recipient_id: a.id, body: a.body });
      break;
    case "read":
      result = await db.rpc("mark_messages_read", { other_id: a.id });
      break;
    case "block":
      result = await toggle(
        "blocks",
        { user_id: uid, blocked_id: a.id },
        s.blocks.includes(String(a.id)),
      );
      break;
    case "report":
      result = await db.from("reports").insert({
        reporter_id: uid,
        target_type: a.type,
        target_id: a.id,
        reason: a.reason,
      });
      break;
    case "deleteDiscussion":
      result = await db.from("discussions").delete().eq("id", a.id);
      break;
    case "deleteReply":
      result = await db.from("replies").delete().eq("id", a.id);
      break;
  }
  if (result?.error) throw new Error(result.error.message);
}
type Context = {
  state: CommunityState | null;
  passwordChangeRequired: boolean;
  loading: boolean;
  busy: boolean;
  error: string;
  notice: string;
  act: (action: Action, args: Args, notice?: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  notify: (text: string) => void;
  resetDemo: () => void;
  logout: () => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
};
const Store = createContext<Context | null>(null);
export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);
  const [state, setState] = useState<CommunityState | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const ref = useRef(state);
  ref.current = state;
  const mutating = useRef(false);
  const libraryChannel = useRef<BroadcastChannel | null>(null);
  const generation = useRef(0);
  const notify = useCallback((text: string) => setNotice(text), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (!isDemo) return;
    const sync = (event: StorageEvent) => {
      if (event.key === KEY && event.newValue) {
        try {
          const next = JSON.parse(event.newValue);
          if (next?.profile?.id)
            setState({ ...next, reports: next.reports || [] });
        } catch {}
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const refresh = useCallback(async () => {
    if (isDemo) return;
    const gen = ++generation.current;
    try {
      if (!isConfigured) {
        setLoading(false);
        return;
      }
      const { data, error: authError } = await supabase().auth.getUser();
      if (gen !== generation.current) return;
      if (authError || !data.user) {
        setState(null);
        setPasswordChangeRequired(false);
        return;
      }
      const mustChange =
        data.user.app_metadata.password_change_required === true;
      setPasswordChangeRequired(mustChange);
      if (mustChange) {
        setState(null);
        setError("");
        return;
      }
      const next = await loadLive(data.user.id, data.user.email || "");
      if (gen === generation.current) {
        setState(next);
        setError("");
      }
    } catch (e) {
      if (gen === generation.current) {
        setState(null);
        setError(
          e instanceof Error ? e.message : "Could not load your account.",
        );
      }
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, []);
  // Tell other open CSMN tabs to reload after a successful library edit.
  useEffect(() => {
    if (isDemo || !state?.profile.id || typeof BroadcastChannel === "undefined")
      return;
    const channel = new BroadcastChannel(`csmn-library:${state.profile.id}`);
    libraryChannel.current = channel;
    channel.onmessage = (event) => {
      if (event.data === "library-updated") void refresh();
    };
    return () => {
      libraryChannel.current = null;
      channel.close();
    };
  }, [state?.profile.id, refresh]);
  useEffect(() => {
    if (isDemo) {
      try {
        const raw = localStorage.getItem(KEY);
        const saved = raw ? JSON.parse(raw) : null;
        setState(
          saved?.profile?.id && Array.isArray(saved.replyReactions)
            ? { ...saved, reports: saved.reports || [] }
            : initialDemo(),
        );
      } catch {
        setState(initialDemo());
      }
      setLoading(false);
      return;
    }
    void refresh();
    if (!isConfigured) return;
    const {
      data: { subscription },
    } = supabase().auth.onAuthStateChange(() => {
      setTimeout(() => void refresh(), 0);
    });
    return () => subscription.unsubscribe();
  }, [refresh]);
  useEffect(() => {
    if (!state || isDemo || !isConfigured) return;
    const db = supabase();
    let timer: ReturnType<typeof setTimeout>;
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(), 250);
    };
    const channel = db
      .channel(`community:${state.profile.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${state.profile.id}`,
        },
        reload,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${state.profile.id}`,
        },
        reload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "discussions" },
        reload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "replies" },
        reload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reactions" },
        reload,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reply_reactions" },
        reload,
      )
      .subscribe();
    // Reconcile deletions, profile changes, and expired signed avatar URLs as well.
    const poll = setInterval(reload, 60000);
    window.addEventListener("focus", reload);
    return () => {
      window.removeEventListener("focus", reload);
      clearTimeout(timer);
      clearInterval(poll);
      void db.removeChannel(channel);
    };
  }, [state?.profile.id, refresh]);
  const act = async (action: Action, args: Args, message?: string) => {
    if (!ref.current) {
      setNotice("Sign in to take part in the community.");
      return false;
    }
    if (mutating.current) return false;
    mutating.current = true;
    setBusy(true);
    setError("");
    try {
      if (isDemo) {
        const next = demoAction(ref.current, action, args);
        localStorage.setItem(KEY, JSON.stringify(next));
        setState(next);
      } else {
        await liveAction(ref.current, action, args);
        await refresh();
        if (
          ["save", "collection", "collectionItem", "deleteCollection", "register", "registrationDetails"].includes(
            action,
          )
        ) {
          libraryChannel.current?.postMessage("library-updated");
        }
      }
      if (message) setNotice(message);
      return true;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "That change could not be saved. Please try again.",
      );
      return false;
    } finally {
      mutating.current = false;
      setBusy(false);
    }
  };
  const uploadAvatar = async (file: File) => {
    if (!ref.current) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setError("Choose a JPG, PNG, or WebP image smaller than 2 MB.");
      return;
    }
    if (isDemo) {
      const reader = new FileReader();
      reader.onload = () =>
        void act(
          "profile",
          { avatar_url: reader.result },
          "Profile photo updated",
        );
      reader.readAsDataURL(file);
      return;
    }
    try {
      const path = `${ref.current.profile.id}/avatar.${file.type.split("/")[1]}`;
      const r = await supabase()
        .storage.from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (r.error) throw r.error;
      await act("profile", { avatar_path: path }, "Profile photo updated");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo upload failed.");
    }
  };
  return (
    <Store.Provider
      value={{
        state,
        passwordChangeRequired,
        loading,
        busy,
        error,
        notice,
        act,
        refresh,
        notify,
        uploadAvatar,
        resetDemo: () => {
          const next = initialDemo();
          localStorage.setItem(KEY, JSON.stringify(next));
          setState(next);
          notify("Demo reset");
        },
        logout: async () => {
          if (!isDemo && isConfigured) {
            await supabase().auth.signOut();
            ++generation.current;
            setState(null);
            setPasswordChangeRequired(false);
          }
        },
      }}
    >
      {children}
    </Store.Provider>
  );
}
export function useCommunity() {
  const c = useContext(Store);
  if (!c) throw new Error("Missing community provider");
  return c;
}
