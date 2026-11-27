import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { APP_NAME } from "../config";
import { useAuth } from "../lib/auth";
import { Logo, RennesSkyline } from "./Illustrations";
import { Avatar } from "./ui";

const NAV = [
  { to: "/home", label: "Home", emoji: "🏡" },
  { to: "/roadmap", label: "Roadmap", emoji: "🗺️" },
  { to: "/people", label: "People", emoji: "🤝" },
  { to: "/explore", label: "Explore", emoji: "🧭" },
  { to: "/community", label: "Community", emoji: "💬" },
  { to: "/resources", label: "Resources", emoji: "📚" },
];

function useInboxCount() {
  const { user } = useAuth();
  const location = useLocation();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!user) return;
    api<{ incoming: unknown[] }>("/connections")
      .then((c) => setCount(c.incoming.length))
      .catch(() => setCount(0));
  }, [user, location.pathname]);
  return count;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const inbox = useInboxCount();
  const [menu, setMenu] = useState(false);
  const location = useLocation();

  useEffect(() => setMenu(false), [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[500] border-b-2 border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/home" className="flex items-center gap-2">
            <Logo className="h-9 w-9 transition-transform hover:rotate-12" />
            <span className="font-display text-xl font-extrabold">{APP_NAME}</span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `rounded-full border-2 px-3 py-1.5 text-sm font-bold transition ${
                    isActive ? "border-ink bg-sun shadow-pop-sm" : "border-transparent hover:border-ink/30"
                  }`
                }
              >
                <span className="mr-1">{n.emoji}</span>
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link to="/contribute" className="btn btn-sm hidden sm:inline-flex" title="Add a school or a company">
              ➕ Contribute
            </Link>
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
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full" aria-label="Account menu">
                  <Avatar profile={user} size="sm" />
                </button>
                {menu && (
                  <div className="card animate-pop-in absolute right-0 mt-3 w-56 overflow-hidden p-2">
                    <div className="px-3 py-2">
                      <div className="font-bold">{user.full_name}</div>
                      <div className="text-xs text-ink-soft">{user.email}</div>
                    </div>
                    <MenuLink to={`/profile/${user.id}`}>🪪 My profile</MenuLink>
                    <MenuLink to="/profile/edit">✏️ Edit my journey</MenuLink>
                    <MenuLink to="/contribute">➕ Contribute</MenuLink>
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
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 md:pb-16">
        <Outlet />
      </main>

      <footer className="hidden border-t-2 border-ink bg-paper-2 md:block">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-4 pt-6">
          <div className="pb-6 text-sm text-ink-soft">
            <div className="font-display text-lg font-extrabold text-ink">{APP_NAME}</div>
            Made with 🧈 and galettes in Rennes · Hackathon prototype · All students are fictional ·{" "}
            <Link to="/support" className="font-bold underline">
              Support us
            </Link>
          </div>
          <RennesSkyline className="h-24 w-auto shrink-0" />
        </div>
      </footer>

      {/* mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-[500] grid grid-cols-6 border-t-2 border-ink bg-paper lg:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            className={({ isActive }) =>
              `flex flex-col items-center py-2 text-[10px] font-bold ${isActive ? "bg-sun" : ""}`
            }
          >
            <span className="text-lg leading-none">{n.emoji}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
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
