export type Section =
  | "home"
  | "songs"
  | "studies"
  | "discussions"
  | "messages"
  | "contacts"
  | "discover"
  | "events"
  | "profile"
  | "settings"
  | "bible"
  | "login";
export type Resource = {
  id: string;
  kind: "song" | "study";
  title: string;
  titleEnglish?: string;
  titleChinese?: string;
  language: "en" | "zh";
  themes: string[];
  author: string;
  performer?: string;
  searchTerms?: string;
  description: string;
  duration?: string;
  days?: number;
  lyrics?: string;
  lyricsUrl?: string;
  content?: string;
  videoUrl?: string;
  audioUrl?: string;
  fileUrl?: string;
};
export type CommunityEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt?: string;
  askDietaryNeeds?: boolean;
  location: string;
  category: string;
};
export type Catalog = {
  resources: Resource[];
  events: CommunityEvent[];
  source: "demo" | "sanity" | "unconfigured" | "error";
  error?: string;
};
export type MemberRole = "user" | "administrator";
export type Profile = {
  id: string;
  role: MemberRole;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  avatar_path?: string | null;
  bio: string;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  email: string;
  hometown: string;
  study: string;
  university: string;
  job: string;
  company: string;
  visibility: Record<string, boolean>;
  discoverable: boolean;
};
export type Member = Pick<
  Profile,
  "id" | "first_name" | "last_name" | "avatar_url" | "bio"
> &
  Partial<
    Omit<
      Profile,
      | "id"
      | "first_name"
      | "last_name"
      | "avatar_url"
      | "bio"
      | "visibility"
      | "role"
    >
  >;
export type SavedItem = { resource_id: string; kind: "song" | "study" };
export type Collection = { id: string; name: string; kind: "song" | "study" };
export type CollectionItem = { collection_id: string; resource_id: string };
export type Discussion = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  created_at: string;
};
export type Reply = {
  id: string;
  discussion_id: string;
  author_id: string;
  body: string;
  parent_id: string | null;
  created_at: string;
};
export type Reaction = { discussion_id: string; user_id: string };
export type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};
export type CommunityState = {
  profile: Profile;
  members: Member[];
  saved: SavedItem[];
  collections: Collection[];
  collectionItems: CollectionItem[];
  contacts: string[];
  registrations: string[];
  registrationDietaryNeeds?: Record<string, string>;
  discussions: Discussion[];
  replies: Reply[];
  reactions: Reaction[];
  replyReactions: { reply_id: string; user_id: string }[];
  messages: Message[];
  blocks: string[];
  reports: {
    id: string;
    target_type: string;
    target_id: string;
    reason: string;
  }[];
};
