import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { qs } from "../../api/client";
import QuestFlyer from "../../components/quests/QuestFlyer";
import { Empty, ErrorBox, Loading } from "../../components/ui";
import { dateLocale, plural, t } from "../../lib/i18n";
import { CATEGORY_META, CATEGORY_ORDER, KINDS_BY_CATEGORY, KIND_META } from "../../lib/quests";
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
  const hasFilters = Boolean(category || kind || status || q || scope);
  const total = dir.data ? Object.values(dir.data).reduce((s, c) => s + c.total, 0) : 0;
  const today = new Date().toLocaleDateString(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <div>
      {/* masthead */}
      <header className="mb-6">
        <div className="masthead-rule" />
        <div className="flex flex-wrap items-end justify-between gap-4 py-4">
          <div>
            <div className="kicker text-ink-soft">
              {t("{city} edition", { city: board.data?.city || "Rennes" })} · {today} · {plural(total, "{n} open quest", "{n} open quests")}
            </div>
            <h1 className="mt-1 text-5xl font-extrabold leading-none sm:text-6xl">{t("The Quest Board")}</h1>
          </div>
          <Link to="/quests/new" className="btn btn-ink text-base">
            ＋ {t("Post a quest")}
          </Link>
        </div>
        <div className="masthead-rule" />
      </header>

      {mine.data && mine.data.to_confirm.length > 0 && (
        <div className="card mb-6 flex flex-wrap items-center gap-3 bg-sun p-4">
          <span className="text-2xl">✍️</span>
          <span className="flex-1 font-bold">
            {mine.data.to_confirm.length === 1
              ? t("“{title}” is waiting for your confirmation.", { title: mine.data.to_confirm[0].title })
              : t("{n} quests are waiting for your confirmation.", { n: mine.data.to_confirm.length })}
          </span>
          <Link to={`/quests/${mine.data.to_confirm[0].id}`} className="btn btn-ink btn-sm">
            {t("Confirm now →")}
          </Link>
        </div>
      )}

      <section className="mb-6 space-y-3" aria-label={t("Find quests")}>
        <div className="flex flex-wrap items-center gap-3">
          <form key={q} role="search" className="flex min-w-0 flex-1 items-center gap-2" onSubmit={(event) => {
            event.preventDefault();
            set({ q: String(new FormData(event.currentTarget).get("q") || "").trim() });
          }}>
            <input className="input min-w-0 flex-1" type="search" name="q" defaultValue={q} placeholder={t("Search quests")} aria-label={t("Search quests")} />
            <button className="btn" type="submit">{t("Search")}</button>
          </form>
          {hasFilters && <button className="text-sm font-bold underline" onClick={() => setParams({}, { replace: true })}>{t("Clear all")}</button>}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label={t("Quest feeds")}>
          {SCOPES.map((s) => (
            <button key={s.key} aria-pressed={scope === s.key}
              className={`btn btn-sm shrink-0 ${scope === s.key ? "btn-ink" : ""}`} onClick={() => set({ scope: s.key })}>
              {t(s.label)}
            </button>
          ))}
        </div>
        <details className="card-flat bg-paper-2 px-4 py-2">
          <summary className="cursor-pointer text-sm font-bold">
            {t("Filters")}{category && CATEGORY_META[category as QuestCategory] ? ` · ${CATEGORY_META[category as QuestCategory].label}` : ""}
            {kind && ` · ${KIND_META[kind]?.label ?? kind}`}{status === "done" ? ` · ${t("Completed")}` : status === "all" ? ` · ${t("All statuses")}` : ""}
          </summary>
          <div className="mt-3 grid gap-3 pb-2 sm:grid-cols-3">
            <label className="text-sm font-bold">{t("Category")}
              <select className="input mt-1" value={category} onChange={(e) => set({ category: e.target.value, kind: "" })}>
                <option value="">{t("All categories")}</option>
                {CATEGORY_ORDER.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">{t("Topic")}
              <select className="input mt-1" disabled={!category} value={kind} onChange={(e) => set({ kind: e.target.value })}>
                <option value="">{t("All topics")}</option>
                {(KINDS_BY_CATEGORY[category as QuestCategory] ?? []).map((k) => <option key={k} value={k}>{KIND_META[k].label}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">{t("Status")}
              <select className="input mt-1" value={status} onChange={(e) => set({ status: e.target.value })}>
                <option value="">{t("Open quests")}</option>
                <option value="done">{t("Completed")}</option>
                <option value="all">{t("All statuses")}</option>
              </select>
            </label>
          </div>
        </details>
      </section>

      {board.error && <ErrorBox message={board.error} onRetry={board.reload} />}
      {board.loading && !board.data && <Loading label={t("Pinning the flyers…")} />}
      {board.data?.quests.length === 0 && (
        <Empty emoji="📌" title={t("No quest here yet")}>
          {hasFilters && <button className="mr-3 font-bold underline" onClick={() => setParams({}, { replace: true })}>{t("Reset filters")}</button>}
          <Link to="/quests/new" className="font-bold underline">{t("Post a quest")}</Link>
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
