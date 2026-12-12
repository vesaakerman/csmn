"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  Music2,
  BookOpen,
  Library,
  MessagesSquare,
  CalendarDays,
  Users,
  Globe2,
  UserRound,
  Settings,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Check,
  AlertCircle,
  Database,
} from "lucide-react";
import { CommunityProvider, useCommunity } from "@/lib/community-store";
import { isDemo } from "@/lib/supabase";
import type { Catalog } from "@/lib/types";
import { Avatar, Loading, MemberGate } from "./ui";
import {
  HomeView,
  EventsView,
  BibleView,
  LoginView,
  ChangePasswordView,
  SettingsView,
} from "./main-views";
import { LibraryView, ResourceView } from "./library-views";
import { DiscussionsView } from "./discussions";
import { MembersView, MessagesView, ProfileView } from "./members";
const nav = [
  { id: "home", label: "Home", href: "/", icon: Home },
  {
    id: "songs",
    label: "Songs",
    href: "/songs",
    icon: Music2,
    children: [
      ["Explore songs", "/songs"],
      ["Saved songs", "/songs/saved"],
    ],
  },
  {
    id: "studies",
    label: "Studies",
    href: "/studies",
    icon: Library,
    children: [
      ["Find new studies", "/studies"],
      ["Saved studies", "/studies/saved"],
      ["Discussion forum", "/discussions"],
    ],
  },
  {
    id: "bible",
    label: "Bible",
    href: "/bible",
    icon: BookOpen,
    children: [
      ["Old Testament", "/bible/old"],
      ["New Testament", "/bible/new"],
    ],
  },
  {
    id: "community",
    label: "Connect",
    href: "/messages",
    icon: MessagesSquare,
    children: [
      ["Messages", "/messages"],
      ["Saved contacts", "/contacts"],
      ["Meet new contacts", "/discover"],
    ],
  },
  {
    id: "events",
    label: "Events",
    href: "/events",
    icon: CalendarDays,
    children: [
      ["Join new events", "/events"],
      ["Registered events", "/events/registered"],
    ],
  },
];
export function CommunityApp({ catalog }: { catalog: Catalog }) {
  return (
    <CommunityProvider>
      <Shell catalog={catalog} />
    </CommunityProvider>
  );
}
function Shell({ catalog }: { catalog: Catalog }) {
  const path = usePathname(),
    parts = path.split("/").filter(Boolean),
    section = parts[0] || "home",
    router = useRouter();
  const {
    state,
    passwordChangeRequired,
    loading,
    busy,
    error,
    notice,
    logout,
  } = useCommunity();
  const [menu, setMenu] = useState(false),
    [dropdown, setDropdown] = useState("");
  const [profileReminderUserId, setProfileReminderUserId] = useState<
    string | null
  >(null);
  useEffect(() => {
    setMenu(false);
    setDropdown("");
  }, [path]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdown("");
        setMenu(false);
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  const memberSections = [
    "messages",
    "contacts",
    "discover",
    "profile",
    "settings",
    "change-password",
    "discussions",
  ];
  const saved = ["saved", "registered"].includes(parts[1]);
  let content: React.ReactNode;
  if (loading) content = <Loading />;
  else if (passwordChangeRequired)
    content = (
      <ChangePasswordView required onPasswordChanged={setProfileReminderUserId} />
    );
  else if (!state && (memberSections.includes(section) || saved))
    content = <MemberGate />;
  else
    switch (section) {
      case "home":
        content = <HomeView catalog={catalog} />;
        break;
      case "songs":
      case "studies":
        content =
          parts[1] && parts[1] !== "saved" ? (
            <ResourceView
              catalog={catalog}
              id={decodeURIComponent(parts[1])}
              kind={section === "songs" ? "song" : "study"}
            />
          ) : (
            <LibraryView
              key={`${section}-${saved ? "saved" : "explore"}`}
              catalog={catalog}
              kind={section === "songs" ? "song" : "study"}
              savedOnly={saved}
            />
          );
        break;
      case "discussions":
        content = <DiscussionsView />;
        break;
      case "messages":
        content = <MessagesView />;
        break;
      case "contacts":
      case "discover":
        content = <MembersView discover={section === "discover"} />;
        break;
      case "profile":
        content = <ProfileView />;
        break;
      case "events":
        content = <EventsView catalog={catalog} registered={saved} />;
        break;
      case "bible":
        content = <BibleView testament={parts[1] || "old"} />;
        break;
      case "change-password":
        content = isDemo ? <SettingsView /> : <ChangePasswordView />;
        break;
      case "settings":
        content = <SettingsView />;
        break;
      case "login":
        content = <LoginView />;
        break;
      default:
        content = (
          <div className="empty">
            <h1>Page not found</h1>
            <Link href="/">Return home</Link>
          </div>
        );
    }
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {isDemo && (
        <div className="demo-bar">
          <span>INTERACTIVE PREVIEW</span> Demo members · changes stay in this
          browser <Link href="/settings">About this demo</Link>
        </div>
      )}
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="brand" aria-label="CSMN home">
            <span className="brand-mark">
              <BookOpen size={25} />
              <span>CSMN</span>
            </span>
            <span className="brand-copy">
              Chinese Student Ministry<small>NETHERLANDS</small>
            </span>
          </Link>
          <button
            className="mobile-toggle icon-button"
            aria-label={menu ? "Close navigation" : "Open navigation"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <nav
            aria-label="Main navigation"
            className={menu ? "main-nav open" : "main-nav"}
          >
            {nav.map((n) => {
              const active =
                section === n.id ||
                (n.id === "community" &&
                  ["messages", "contacts", "discover"].includes(section)) ||
                (n.id === "studies" && section === "discussions");
              const Icon = n.icon;
              return (
                <div
                  className={`nav-item ${active ? "active" : ""}`}
                  key={n.id}
                >
                  <div className="nav-top">
                    <Link
                      href={n.href}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon size={20} />
                      <span>{n.label}</span>
                    </Link>
                    {n.children && (
                      <button
                        aria-label={`${n.label} menu`}
                        aria-expanded={dropdown === n.id}
                        onClick={() =>
                          setDropdown(dropdown === n.id ? "" : n.id)
                        }
                      >
                        <ChevronDown size={12} />
                      </button>
                    )}
                  </div>
                  {dropdown === n.id && n.children && (
                    <div className="nav-dropdown">
                      {n.children.map(([label, href]) => (
                        <Link key={href} href={href}>
                          {label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          <div className="account-nav">
            <button
              className="account-button"
              aria-label="Account menu"
              aria-expanded={dropdown === "account"}
              onClick={() =>
                setDropdown(dropdown === "account" ? "" : "account")
              }
            >
              <Avatar member={state?.profile} size="small" />
              <ChevronDown size={14} />
            </button>
            {dropdown === "account" && (
              <div className="nav-dropdown account-dropdown">
                {state ? (
                  <>
                    <Link href="/profile">
                      <UserRound size={16} />
                      Personal information
                    </Link>
                    <Link href="/settings">
                      <Settings size={16} />
                      Settings
                    </Link>
                    {!isDemo && state.profile.role === "administrator" && (
                      <Link
                        href="/admin"
                        prefetch={false}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Database size={16} />
                        Backend
                      </Link>
                    )}
                    {!isDemo && (
                      <button
                        onClick={async () => {
                          await logout();
                          router.push("/login");
                          setDropdown("");
                        }}
                      >
                        <LogOut size={16} />
                        Sign out
                      </button>
                    )}
                  </>
                ) : (
                  <Link href="/login">Sign in</Link>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      {dropdown && (
        <button
          className="dropdown-dismiss"
          tabIndex={-1}
          aria-label="Close menu"
          onClick={() => setDropdown("")}
        />
      )}
      <main id="main" className="main-container" aria-busy={busy}>
        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}
        {(catalog.source === "error" || catalog.source === "unconfigured") && (
          <div className="info-banner">
            {catalog.error ||
              "The content library has not been connected yet. Member features can still be used once Supabase is configured."}
          </div>
        )}
        {state &&
          !passwordChangeRequired &&
          profileReminderUserId === state.profile.id && (
            <section
              className="card profile-reminder"
              aria-labelledby="profile-reminder-title"
            >
              <h2 id="profile-reminder-title">
                Complete your personal information
              </h2>
              <p>
                Your password has been changed. Please take a moment to fill in
                your personal information and choose which details you’d like
                to share with the community.
              </p>
              <div className="form-actions">
                <Link
                  className="button primary"
                  href="/profile"
                  onClick={() => setProfileReminderUserId(null)}
                >
                  Fill in personal information
                </Link>
                <button
                  className="text-button"
                  onClick={() => setProfileReminderUserId(null)}
                >
                  Maybe later
                </button>
              </div>
            </section>
          )}
        {content}
      </main>
      <footer className="site-footer">
        <span className="footer-brand">
          CSMN <span>A place to belong. A faith to explore.</span>
        </span>
        <span>
          在这里，一起成长 <span className="footer-dot">·</span> Chinese Student
          Ministry Netherlands
        </span>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
        </div>
      )}
    </>
  );
}
