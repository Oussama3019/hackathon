import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, setToken } from "../api/client";
import { APP_NAME } from "../config";
import { useAuth } from "../lib/auth";
import type { ProfileCard, Wallet } from "../types";
import ErrorBoundary from "./ErrorBoundary";
import { Logo, RennesSkyline } from "./Illustrations";
import RewardBurst from "./quests/RewardBurst";
import { Avatar } from "./ui";

/**
 * Four places. The journey (roadmap) is home; handovers, quests, people and schools all feed into its steps.
 * Rewards live behind the coins pill and the inbox behind 📬, so they need no tab of their own.
 */
export const NAV_GROUPS = [
  {
    key: "home",
    label: "My journey",
    short: "Journey",
    emoji: "🗺️",
    to: "/home",
    match: ["/home", "/roadmap", "/profile", "/rewards"],
    tabs: [],
  },
  {
    // students who leave pass their life on to students who arrive; quests are the other ways to help
    key: "handovers",
    label: "Handovers",
    short: "Handovers",
    emoji: "🔁",
    to: "/handovers",
    match: ["/handovers", "/quests", "/chains", "/knowledge"],
    tabs: [
      { to: "/handovers", label: "Leaving & arriving", short: "Handovers" },
      { to: "/quests", label: "Quest board", short: "Quests" },
      { to: "/chains", label: "Quest chains", short: "Chains" },
      { to: "/knowledge", label: "Knowledge" },
    ],
  },
  {
    key: "community",
    label: "People",
    short: "People",
    emoji: "🤝",
    to: "/people",
    match: ["/people", "/community", "/inbox"],
    tabs: [
      { to: "/people", label: "Who can help" },
      { to: "/community", label: "Q&A forum", short: "Q&A" },
    ],
  },
  {
    key: "explore",
    label: "Explore",
    short: "Explore",
    emoji: "🧭",
    to: "/explore",
    match: ["/explore", "/schools", "/resources", "/contribute"],
    tabs: [
      { to: "/explore", label: "Schools map", short: "Map" },
      { to: "/resources", label: "Guides" },
      { to: "/contribute", label: "Contribute" },
    ],
  },
];

const mobileDestinations = [
  ...NAV_GROUPS.slice(0, 2),
  { key: "post", label: "Post", to: "/quests/new", emoji: "+" },
  ...NAV_GROUPS.slice(2),
];

function groupFor(path: string) {
  return NAV_GROUPS.find((g) => g.match.some((m) => path === m || path.startsWith(m + "/")));
}

function useHeaderData() {
  const { user } = useAuth();
  const location = useLocation();
  const [inbox, setInbox] = useState(0);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  useEffect(() => {
    if (!user) return;
    const load = () => {
      api<{ incoming: unknown[] }>("/connections").then((c) => setInbox(c.incoming.length)).catch(() => undefined);
      api<Wallet>("/me/rewards").then(setWallet).catch(() => undefined);
    };
    load();
    window.addEventListener("gs:wallet", load);
    return () => window.removeEventListener("gs:wallet", load);
  }, [user, location.pathname]);
  return { inbox, wallet };
}

/** One-click account switcher for the live demo (demo accounts only). */
function DemoSwitcher() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [demo, setDemo] = useState<{ password: string; accounts: { email: string; profile: ProfileCard }[] } | null>(null);
  useEffect(() => {
    api("/auth/demo-accounts").then(setDemo).catch(() => undefined);
  }, []);
  if (!user || !demo || !user.email?.endsWith("@demo.student")) return null;

  const switchTo = async (email: string) => {
    const res = await api<{ token: string }>("/auth/login", { body: { email, password: demo.password } });
    setToken(res.token);
    window.location.reload();
  };

  return (
    <div className="border-t border-ink/10 pt-1">
      {open ? (
        <div className="flex flex-wrap items-center gap-2 px-2 py-2">
          {demo.accounts.map((a) => (
            <button
              key={a.email}
              onClick={() => switchTo(a.email)}
              title={`Switch to ${a.profile.full_name}`}
              className={`rounded-full ${a.email === user.email ? "ring-4 ring-ink/30" : "opacity-80 hover:opacity-100"}`}
            >
              <Avatar profile={a.profile} size="sm" />
            </button>
          ))}
          <button className="ml-1 text-sm font-bold" onClick={() => setOpen(false)} aria-label="Close switcher">
            ✕
          </button>
        </div>
      ) : (
        <button className="w-full rounded-xl px-3 py-2 text-left text-sm font-bold hover:bg-sun-soft" onClick={() => setOpen(true)} title="Switch demo account">
          Switch demo account
        </button>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { inbox, wallet } = useHeaderData();
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const group = groupFor(location.pathname);

  useEffect(() => {
    setMenu(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[500] border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/home" aria-label="Home" className="flex shrink-0 items-center gap-2">
            <Logo className="h-9 w-9 transition-transform hover:rotate-12" />
            <span className="hidden font-display text-xl font-extrabold sm:inline">{APP_NAME}</span>
          </Link>

          <nav className="ml-3 hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV_GROUPS.map((g) => {
              const active = group?.key === g.key;
              return (
                <Link
                  key={g.key}
                  to={g.to}
                  aria-current={active ? "location" : undefined}
                  className={`whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 text-[0.95rem] font-bold transition ${
                    active ? "border-ink bg-sun shadow-pop-sm" : "border-transparent hover:border-ink/25"
                  }`}
                >
                  <span className="mr-1.5">{g.emoji}</span>
                  {g.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden lg:block"><Link to="/quests/new" className="btn btn-sun">＋ Post a quest</Link></div>
            {wallet && user?.role !== "admin" && (
              <Link
                to="/rewards"
                className="mono flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-bold shadow-pop-sm"
                title={`Level ${wallet.level.level} · ${wallet.level.xp} XP · ${wallet.coins} Campus Coins`}
              >
                <span>⭐ Lv{wallet.level.level}</span>
                <span className="text-ink/30">|</span>
                <span>🪙 {wallet.coins}</span>
              </Link>
            )}
            <Link to="/inbox" className="btn btn-sm relative" aria-label="Inbox">
              📬
              {inbox > 0 && (
                <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-tomato px-1 text-[11px] font-extrabold">
                  {inbox}
                </span>
              )}
            </Link>
            {user && (
              <div className="relative" onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
              }} onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setMenu(false);
                  menuButton.current?.focus();
                }
              }}>
                <button ref={menuButton} onClick={() => setMenu((m) => !m)} className="flex items-center rounded-full" aria-label="Account menu" aria-expanded={menu}>
                  <Avatar profile={user} size="sm" />
                </button>
                {menu && (
                  <div className="card animate-pop-in absolute right-0 mt-3 w-56 overflow-hidden p-2">
                    <div className="px-3 py-2">
                      <div className="font-bold">{user.full_name}</div>
                      <div className="text-xs text-ink-soft">{user.email}</div>
                    </div>
                    <MenuLink to={`/profile/${user.id}`}>🪪 My profile</MenuLink>
                    <MenuLink to="/profile/edit">✏️ Edit my situation</MenuLink>
                    <MenuLink to="/rewards">🪙 Rewards & progress</MenuLink>
                    {user.role === "admin" && <MenuLink to="/admin">🛡️ Moderation</MenuLink>}
                    <DemoSwitcher />
                    <MenuLink to="/support">💛 Support us</MenuLink>
                    <button
                      className="w-full rounded-xl px-3 py-2 text-left text-sm font-bold hover:bg-tomato-soft"
                      onClick={async () => {
                        await logout();
                        navigate("/");
                      }}
                    >
                      👋 Log out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {group && group.tabs.length > 1 && location.pathname !== "/quests/new" && (
          <div className="border-t border-ink/15 bg-paper">
            <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4" aria-label={`${group.label} sections`}>
              {group.tabs.map((t) => {
                const active =
                  location.pathname === t.to ||
                  location.pathname.startsWith(t.to + "/") ||
                  (t.to === "/explore" && location.pathname.startsWith("/schools"));
                return (
                  <Link
                    key={t.to}
                    to={t.to}
                    aria-current={active ? "page" : undefined}
                    className={`whitespace-nowrap border-b-[3px] px-2.5 py-2 text-sm font-bold transition sm:px-3 ${
                      active ? "border-tomato text-ink" : "border-transparent text-ink-soft hover:text-ink"
                    }`}
                  >
                    <span className="sm:hidden">{"short" in t ? t.short : t.label}</span>
                    <span className="hidden sm:inline">{t.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 lg:pb-16">
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="hidden border-t-2 border-ink bg-paper-2 md:block">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-4 pt-6">
          <div className="pb-6 text-sm text-ink-soft">
            <div className="font-display text-lg font-extrabold text-ink">{APP_NAME}</div>
            Your journey helps someone else's journey · Hackathon prototype · All students and partners are fictional ·{" "}
            <Link to="/support" className="font-bold underline">
              Support us
            </Link>
          </div>
          <RennesSkyline className="h-20 w-auto shrink-0" />
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-[500] grid grid-cols-5 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main">
        {mobileDestinations.map((item) => {
          const composing = location.pathname === "/quests/new";
          const active = composing ? item.key === "post" : group?.key === item.key;
          return (
            <Link key={item.key} to={item.to} aria-current={active ? "location" : undefined}
              aria-label={item.key === "post" ? "Post a quest" : item.label}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-bold ${active ? "bg-sun-soft" : ""}`}>
              <span aria-hidden className={item.key === "post" ? "rounded-full border-2 border-ink bg-sun px-2 text-xl leading-none" : "text-xl leading-none"}>{item.emoji}</span>
              {"short" in item ? item.short : item.label}
            </Link>
          );
        })}
      </nav>
      <RewardBurst />
    </div>
  );
}

function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="block rounded-xl px-3 py-2 text-sm font-bold hover:bg-sun-soft">
      {children}
    </Link>
  );
}
