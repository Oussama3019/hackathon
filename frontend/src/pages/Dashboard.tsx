import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NeedPicker, RecommendationList } from "../components/Matching";
import QuestFlyer from "../components/quests/QuestFlyer";
import TaskItem from "../components/TaskItem";
import { Chip, ErrorBox, Loading, ProgressRing } from "../components/ui";
import { useAuth } from "../lib/auth";
import { STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { QuestCard, Roadmap, Wallet } from "../types";

export default function Dashboard() {
  const { user } = useAuth();
  const roadmap = useApi<Roadmap>("/roadmap");
  const needs = useApi<{ primary: string }>("/needs");
  const quests = useApi<{ quests: QuestCard[] }>("/quests");
  const mine = useApi<{ to_confirm: QuestCard[] }>("/quests/mine");
  const wallet = useApi<Wallet>("/me/rewards");
  const [need, setNeed] = useState<string | null>(null);

  useEffect(() => {
    if (needs.data && need === null) setNeed(needs.data.primary);
  }, [needs.data, need]);

  if (!user) return null;
  const firstName = user.full_name.split(" ")[0];
  const open = roadmap.data?.tasks.filter((t) => t.status !== "done") ?? [];
  const city = user.arrival_stage === "before_arrival" ? user.city_destination : user.city_current;

  return (
    <div className="space-y-12">
      {/* hello */}
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="hand text-3xl text-tomato">salut {firstName} !</div>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
            {user.arrival_stage === "before_arrival" ? (
              <>Getting ready for <span className="squiggle">{city || "your new city"}</span></>
            ) : (
              <>Your week in <span className="squiggle">{city || "town"}</span></>
            )}
          </h1>
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip color="sky">{STATUS_LABEL.arrival_stage[user.arrival_stage]}</Chip>
            {user.housing_status === "looking" && <Chip color="tomato">{STATUS_LABEL.housing_status.looking}</Chip>}
            {user.internship_status === "looking" && <Chip color="sun">{STATUS_LABEL.internship_status.looking}</Chip>}
          </div>
        </div>
        {wallet.data && (
          <Link to="/rewards" className="card card-hover flex items-center gap-4 px-5 py-3">
            <div>
              <div className="kicker text-ink-soft">level {wallet.data.level.level}</div>
              <div className="font-display text-xl font-extrabold">{wallet.data.level.name}</div>
            </div>
            <div className="mono text-right text-sm">
              <div>⭐ {wallet.data.level.xp} XP</div>
              <div>🪙 {wallet.data.coins}</div>
            </div>
          </Link>
        )}
      </section>

      {mine.data && mine.data.to_confirm.length > 0 && (
        <Link to={`/quests/${mine.data.to_confirm[0].id}`} className="card card-hover flex flex-wrap items-center gap-3 bg-sun p-4">
          <span className="text-2xl">✍️</span>
          <span className="flex-1 text-lg font-bold">
            {mine.data.to_confirm[0].creator.full_name.split(" ")[0]} says “{mine.data.to_confirm[0].title}” is done. Can you confirm?
          </span>
          <span className="btn btn-ink btn-sm">Confirm →</span>
        </Link>
      )}

      {/* quests + next steps */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold">📌 Quests near you</h2>
            <div className="flex gap-2">
              <Link to="/quests/new" className="btn btn-sm btn-sun">＋ Post a quest</Link>
              <Link to="/quests" className="btn btn-sm">Quest board →</Link>
            </div>
          </div>
          {quests.loading && !quests.data && <Loading />}
          <div className="grid grid-cols-1 gap-x-5 gap-y-7 pt-2 sm:grid-cols-2">
            {quests.data?.quests.slice(0, 4).map((q) => <QuestFlyer key={q.id} q={q} compact />)}
          </div>
        </div>

        {roadmap.data && roadmap.data.progress.total === 0 ? (
          <div className="card self-start bg-mint-soft p-5">
            <h2 className="text-xl font-extrabold">🎉 You're settled in</h2>
            <p className="mt-2 text-sm">
              No steps left for you. Newcomers are arriving: your experience can save them weeks.
            </p>
            <Link to="/quests?scope=nearby" className="btn btn-sm btn-ink mt-4 w-full">Help a newcomer →</Link>
          </div>
        ) : (
        <div className="card self-start p-5">
          <div className="flex items-center gap-4">
            {roadmap.data && <ProgressRing percent={roadmap.data.progress.percent} size={84} />}
            <div>
              <h2 className="text-xl font-extrabold">🗺️ Next steps</h2>
              <p className="text-sm text-ink-soft">
                {roadmap.data ? `${roadmap.data.progress.done} of ${roadmap.data.progress.total} done` : "…"}
              </p>
            </div>
          </div>
          {roadmap.error && <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />}
          <div className="mt-4 space-y-2">
            {open.slice(0, 3).map((t) => (
              <TaskItem
                key={t.id}
                task={t}
                expandable={false}
                onUpdated={(task, progress) =>
                  roadmap.setData((r) => r && { progress, tasks: r.tasks.map((x) => (x.id === task.id ? { ...x, status: task.status } : x)) })
                }
              />
            ))}
          </div>
          <Link to="/roadmap" className="btn btn-sm mt-4 w-full">Full roadmap →</Link>
        </div>
        )}
      </section>

      {/* people */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold">🤝 Students who can help you</h2>
          <Link to={`/people${need ? `?need=${need}` : ""}`} className="btn btn-sm">See everyone →</Link>
        </div>
        {need && (
          <>
            <NeedPicker value={need} onChange={setNeed} />
            <div className="mt-5">
              <RecommendationList need={need} limit={3} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}
