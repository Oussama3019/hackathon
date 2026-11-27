import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { qs } from "../../api/client";
import QuestFlyer from "../../components/quests/QuestFlyer";
import { Empty, ErrorBox, Loading } from "../../components/ui";
import { COLOR_BG, COLOR_SOFT } from "../../lib/meta";
import { CATEGORY_META, CATEGORY_ORDER, KIND_META } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { QuestCard, QuestCategory } from "../../types";

type Directory = Record<QuestCategory, { total: number; kinds: Record<string, number> }>;

const SCOPES = [
  { key: "", label: "For you" },
  { key: "nearby", label: "Nearby" },
  { key: "upcoming", label: "Upcoming" },
  { key: "recent", label: "New" },
  { key: "chains", label: "In a chain" },
  { key: "mine", label: "Mine" },
];

export default function QuestBoard() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const kind = params.get("kind") ?? "";
  const scope = params.get("scope") ?? "";
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const path = useMemo(() => `/quests${qs({ category, kind, scope, q, status })}`, [category, kind, scope, q, status]);
  const board = useApi<{ city: string; quests: QuestCard[] }>(path);
  const dir = useApi<Directory>("/quests/directory");
  const mine = useApi<{ to_confirm: QuestCard[] }>("/quests/mine");

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const total = dir.data ? Object.values(dir.data).reduce((s, c) => s + c.total, 0) : 0;
  const today = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <div>
      {/* masthead */}
      <header className="mb-6">
        <div className="masthead-rule" />
        <div className="flex flex-wrap items-end justify-between gap-4 py-4">
          <div>
            <div className="kicker text-ink-soft">
              {board.data?.city || "Rennes"} edition · {today} · {total} open quests
            </div>
            <h1 className="mt-1 text-5xl font-extrabold leading-none sm:text-6xl">The Quest Board</h1>
            <p className="mt-2 text-lg text-ink-soft">Your journey helps someone else's journey.</p>
          </div>
          <Link to="/quests/new" className="btn btn-ink text-base">
            ＋ Post a quest
          </Link>
        </div>
        <div className="masthead-rule" />
      </header>

      {mine.data && mine.data.to_confirm.length > 0 && (
        <div className="card mb-6 flex flex-wrap items-center gap-3 bg-sun p-4">
          <span className="text-2xl">✍️</span>
          <span className="flex-1 font-bold">
            {mine.data.to_confirm.length === 1
              ? `“${mine.data.to_confirm[0].title}” is waiting for your confirmation.`
              : `${mine.data.to_confirm.length} quests are waiting for your confirmation.`}
          </span>
          <Link to={`/quests/${mine.data.to_confirm[0].id}`} className="btn btn-ink btn-sm">
            Confirm now →
          </Link>
        </div>
      )}

      {/* directory: the four categories, Craigslist style */}
      <section
        className="mb-8 grid grid-cols-1 gap-[2px] overflow-hidden rounded-xl border-2 border-ink bg-ink sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Categories"
      >
        {CATEGORY_ORDER.map((c) => {
          const meta = CATEGORY_META[c];
          const counts = dir.data?.[c];
          const active = category === c;
          return (
            <div key={c} className={`p-4 ${active ? COLOR_SOFT[meta.color] : "bg-white"}`}>
              <button
                onClick={() => set({ category: active && !kind ? "" : c, kind: "" })}
                className="flex w-full items-center justify-between gap-2 text-left"
                aria-pressed={active}
              >
                <span className="font-display text-lg font-extrabold">
                  {meta.emoji} {meta.label}
                </span>
                <span className={`mono rounded-full border-2 border-ink px-2 text-xs font-bold ${COLOR_BG[meta.color]}`}>{counts?.total ?? 0}</span>
              </button>
              <p className="mt-1 text-xs text-ink-soft">{meta.blurb}</p>
              <ul className="mono mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                {Object.entries(counts?.kinds ?? {}).map(([k, n]) => (
                  <li key={k}>
                    <button
                      onClick={() => set({ category: c, kind: kind === k && active ? "" : k })}
                      className={`underline decoration-dotted underline-offset-2 hover:text-tomato ${active && kind === k ? "font-bold text-tomato" : ""}`}
                    >
                      {KIND_META[k]?.label ?? k} ({n})
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {/* filters */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {SCOPES.map((s) => (
          <button key={s.key} className={`btn btn-sm ${scope === s.key ? "btn-ink" : ""}`} onClick={() => set({ scope: s.key })}>
            {s.label}
          </button>
        ))}
        <select className="input w-auto py-1.5 text-sm" value={status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
          <option value="">Open quests</option>
          <option value="done">Completed</option>
          <option value="all">Everything</option>
        </select>
        <input
          className="input ml-auto w-full py-1.5 text-sm sm:w-64"
          placeholder="🔍 Search quests…"
          defaultValue={q}
          onKeyDown={(e) => e.key === "Enter" && set({ q: (e.target as HTMLInputElement).value })}
          onBlur={(e) => set({ q: e.target.value })}
          aria-label="Search quests"
        />
      </div>

      {(category || kind) && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <span className="kicker text-ink-soft">showing</span>
          <span className="chip bg-white">
            {category && CATEGORY_META[category as QuestCategory]?.label}
            {kind && ` · ${KIND_META[kind]?.label ?? kind}`}
          </span>
          <button className="text-sm font-bold underline" onClick={() => set({ category: "", kind: "" })}>
            clear
          </button>
        </div>
      )}

      {board.error && <ErrorBox message={board.error} onRetry={board.reload} />}
      {board.loading && !board.data && <Loading label="Pinning the flyers…" />}
      {board.data?.quests.length === 0 && (
        <Empty emoji="📌" title="No quest here yet">
          Be the first: <Link to="/quests/new" className="font-bold underline">post a quest</Link>.
        </Empty>
      )}
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 pt-2 sm:grid-cols-2 lg:grid-cols-3">
        {board.data?.quests.map((quest) => (
          <QuestFlyer key={quest.id} q={quest} />
        ))}
      </div>
    </div>
  );
}
