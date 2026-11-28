import { Link, useParams } from "react-router-dom";
import QuestFlyer from "../../components/quests/QuestFlyer";
import { Avatar, Empty, ErrorBox, Loading, PageHeader } from "../../components/ui";
import { t } from "../../lib/i18n";
import { CATEGORY_META } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { ChainBrief, ChainDetail } from "../../types";

function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="h-4 overflow-hidden rounded-full border-2 border-ink bg-white">
      <div className="h-full bg-mint transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

export default function Chains() {
  const { data, error, loading, reload } = useApi<ChainBrief[]>("/chains");
  return (
    <div>
      <PageHeader kicker={t("bigger journeys")} title={t("Quest chains")} emoji="🧭">
        {t("Several quests linked into one journey. Each stop is run by a different student.")}
      </PageHeader>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty title={t("No chain yet")} />}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {data?.map((c) => (
          <Link key={c.id} to={`/chains/${c.id}`} className="card card-hover block p-6">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{c.emoji}</span>
              <div>
                <h2 className="text-2xl font-extrabold leading-tight">{c.title}</h2>
                <div className="kicker text-ink-soft">{c.city} · {t("{n} students involved", { n: c.contributors_count })}</div>
              </div>
            </div>
            <p className="mt-3 text-ink-soft">{c.description}</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1"><ProgressBar percent={c.progress.percent} /></div>
              <span className="mono text-sm font-bold">{c.progress.done}/{c.progress.total}</span>
            </div>
            <ol className="mt-4 space-y-1 text-sm">
              {c.stops.map((s) => (
                <li key={s.position} className="flex items-center gap-2">
                  <span className={`grid h-6 w-6 place-items-center rounded-full border-2 border-ink text-xs font-bold ${s.status === "COMPLETED" ? "bg-mint" : "bg-white"}`}>
                    {s.status === "COMPLETED" ? "✓" : s.position}
                  </span>
                  <span className={s.status === "COMPLETED" ? "text-ink-soft line-through" : "font-bold"}>{s.title}</span>
                </li>
              ))}
            </ol>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ChainPage() {
  const { id } = useParams();
  const { data: c, error, loading, reload } = useApi<ChainDetail>(`/chains/${id}`);
  if (loading && !c) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!c) return null;
  return (
    <div className="space-y-8">
      <Link to="/chains" className="btn btn-sm">← {t("All chains")}</Link>
      <header className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="kicker text-ink-soft">{t("quest chain")} · {c.city}</div>
            <h1 className="mt-1 text-4xl font-extrabold">{c.emoji} {c.title}</h1>
            <p className="mt-2 text-lg text-ink-soft">{c.description}</p>
          </div>
          <div className="text-center">
            <div className="font-display text-5xl font-extrabold">{c.progress.done}/{c.progress.total}</div>
            <div className="kicker text-ink-soft">{t("stops completed")}</div>
          </div>
        </div>
        <div className="mt-5"><ProgressBar percent={c.progress.percent} /></div>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex -space-x-2">{c.contributors.slice(0, 8).map((p) => <Avatar key={p.id} profile={p} size="sm" />)}</div>
          <span className="text-sm text-ink-soft">{t("{n} students run or joined these quests", { n: c.contributors.length })}</span>
        </div>
      </header>

      {/* the trail */}
      <ol className="relative ml-5 space-y-8 border-l-4 border-dotted border-ink/40 pl-8 sm:ml-6">
        {c.items.map((item) => {
          const done = item.quest.status === "COMPLETED";
          const next = item.position === c.next_position;
          return (
            <li key={item.position} className="relative">
              <span className={`absolute -left-[3.05rem] top-3 grid h-10 w-10 place-items-center rounded-full border-2 border-ink font-display text-lg font-extrabold ${done ? "bg-mint" : next ? "bg-sun" : "bg-white"}`}>
                {done ? "✓" : item.position}
              </span>
              <div className="mb-2 flex items-center gap-2">
                <span className="kicker text-ink-soft">{t("stop {n}", { n: item.position })} · {CATEGORY_META[item.quest.category].label}</span>
                {next && <span className="hand text-xl text-tomato">← {t("next stop")}</span>}
              </div>
              <div className="min-w-0 max-w-xl"><QuestFlyer q={item.quest} compact hideChain /></div>
            </li>
          );
        })}
      </ol>

      <div className="card bg-pink-soft p-6 text-center">
        <div className="hand text-3xl text-tomato">{t("pay it forward")}</div>
        <p className="mx-auto mt-1 max-w-xl text-lg">
          {t("Got help on this journey? When you're settled, run a stop for the next newcomers. No obligation: help stays free.")}
        </p>
        <Link to={`/quests/new?chain=${c.id}`} className="btn btn-ink mt-4">＋ {t("Add a quest to this chain")}</Link>
      </div>
    </div>
  );
}
