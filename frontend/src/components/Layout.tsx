import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, setToken } from "../api/client";
import { APP_NAME } from "../config";
import { useAuth } from "../lib/auth";
import type { ProfileCard, Wallet } from "../types";
import ErrorBoundary from "./ErrorBoundary";
import { Logo, RennesSkyline } from "./Illustrations";
import RewardBurst from "./quests/RewardBurst";
import { Avatar } from "./ui";

/** Four groups instead of eight menu items; each group has its own sub-tabs. */
export const NAV_GROUPS = [
  {
    key: "home",
    label: "My journey",
    emoji: "🏡",
    to: "/home",
    match: ["/home", "/roadmap", "/profile"],
    tabs: [
      { to: "/home", label: "Overview" },
      { to: "/roadmap", label: "Roadmap" },
    ],
  },
  {
    key: "quests",
    label: "Quests",
    emoji: "📌",
    to: "/quests",
    match: ["/quests", "/chains", "/knowledge", "/rewards"],
    tabs: [
      { to: "/quests", label: "Quest board", short: "Board" },
      { to: "/chains", label: "Quest chains", short: "Chains" },
      { to: "/knowledge", label: "Knowledge" },
      { to: "/rewards", label: "Rewards" },
    ],
  },
  {
    key: "community",
    label: "Community",
    emoji: "🤝",
    to: "/people",
    match: ["/people", "/community", "/inbox"],
    tabs: [
      { to: "/people", label: "People" },
      { to: "/community", label: "Q&A forum", short: "Q&A" },
      { to: "/inbox", label: "Inbox" },
    ],
  },
  {
    key: "explore",
    label: "Explore",
    emoji: "🧭",
    to: "/explore",
    match: ["/explore", "/schools", "/resources", "/contribute"],
    tabs: [
      { to: "/explore", label: "Schools map", short: "Map" },
      { to: "/resources", label: "Guides" },
      { to: "/contribute", label: "Add a school", short: "Add" },
    ],
  },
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
    <div className="fixed bottom-20 left-3 z-[600] lg:bottom-4">
      {open ? (
        <div className="card flex items-center gap-2 px-3 py-2">
          <span className="kicker text-ink-soft">demo: be</span>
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
        <button className="btn btn-sm bg-white" onClick={() => setOpen(true)} title="Switch demo account">
          🎭 {user.full_name.split(" ")[0]}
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
  const group = groupFor(location.pathname);

  useEffect(() => {
    setMenu(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[500] border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/home" className="flex shrink-0 items-center gap-2">
            <Logo className="h-9 w-9 transition-transform hover:rotate-12" />
            <span className="hidden font-display text-xl font-extrabold sm:inline">{APP_NAME}</span>
          </Link>

          <nav className="ml-3 hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_GROUPS.map((g) => {
              const active = group?.key === g.key;
              return (
                <Link
                  key={g.key}
                  to={g.to}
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
              <div className="relative">
                <button onClick={() => setMenu((m) => !m)} className="flex items-center rounded-full" aria-label="Account menu">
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

        {group && (
          <div className="border-t border-ink/15 bg-paper">
            <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4" aria-label={`${group.label} sections`}>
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
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 md:pb-16">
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

      {/* mobile bottom bar: the same four groups */}
      <nav className="fixed inset-x-0 bottom-0 z-[500] grid grid-cols-4 border-t-2 border-ink bg-paper md:hidden" aria-label="Main">
        {NAV_GROUPS.map((g) => (
          <Link
            key={g.key}
            to={g.to}
            className={`flex flex-col items-center py-2 text-[11px] font-bold ${group?.key === g.key ? "bg-sun" : ""}`}
          >
            <span className="text-lg leading-none">{g.emoji}</span>
            {g.label}
          </Link>
        ))}
      </nav>

      <DemoSwitcher />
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
