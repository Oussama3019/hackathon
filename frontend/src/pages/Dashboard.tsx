import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Journey from "../components/Journey";
import { NeedPicker, RecommendationList } from "../components/Matching";
import TaskItem from "../components/TaskItem";
import { Chip, ErrorBox, Loading, PersonLine, ProgressRing } from "../components/ui";
import { useAuth } from "../lib/auth";
import { NEED_META, QUESTION_CATEGORIES, STATUS_LABEL, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Connection, QuestionBrief, Roadmap } from "../types";

export default function Dashboard() {
  const { user } = useAuth();
  const roadmap = useApi<Roadmap>("/roadmap");
  const needs = useApi<{ primary: string }>("/needs");
  const inbox = useApi<{ incoming: Connection[]; accepted: Connection[] }>("/connections");
  const city = user?.arrival_stage === "before_arrival" ? user.city_destination : user?.city_current;
  const questions = useApi<QuestionBrief[]>(`/questions?city=${encodeURIComponent(city || "")}`);
  const [need, setNeed] = useState<string | null>(null);

  useEffect(() => {
    if (needs.data && need === null) setNeed(needs.data.primary);
  }, [needs.data, need]);

  if (!user) return null;
  const firstName = user.full_name.split(" ")[0];
  const open = roadmap.data?.tasks.filter((t) => t.status !== "done") ?? [];

  return (
    <div className="space-y-12">
      {/* greeting */}
      <section className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <div className="hand text-3xl text-tomato">salut {firstName} !</div>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
            {user.arrival_stage === "before_arrival" ? (
              <>
                Getting ready for <span className="squiggle">{user.city_destination || "your new city"}</span>
              </>
            ) : (
              <>Here's your journey today</>
            )}
          </h1>
          <div className="mt-4 flex flex-wrap gap-2">
            <Chip color="sky">{STATUS_LABEL.arrival_stage[user.arrival_stage]}</Chip>
            {user.housing_status !== "not_needed" && (
              <Chip color={user.housing_status === "looking" ? "tomato" : "mint"}>{STATUS_LABEL.housing_status[user.housing_status]}</Chip>
            )}
            {user.internship_status !== "not_looking" && (
              <Chip color={user.internship_status === "looking" ? "sun" : "mint"}>{STATUS_LABEL.internship_status[user.internship_status]}</Chip>
            )}
            <Link to="/profile/edit" className="chip bg-white hover:bg-sun-soft">✏️ update my situation</Link>
          </div>
        </div>
      </section>

      {/* journey */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">🪪 My academic journey</h2>
          <Link to={`/profile/${user.id}`} className="btn btn-sm">View my profile</Link>
        </div>
        <Journey education={user.education} />
      </section>

      {/* roadmap */}
      <section className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="card tape flex flex-col items-center gap-4 bg-mint-soft p-6 text-center" style={{ ["--tape" as any]: "var(--color-pink)" }}>
          <h2 className="text-2xl font-extrabold">🗺️ My roadmap</h2>
          {roadmap.data ? (
            <>
              <ProgressRing percent={roadmap.data.progress.percent} label={`${roadmap.data.progress.done}/${roadmap.data.progress.total} done`} />
              <p className="text-sm text-ink-soft">Built from your situation: {roadmap.data.progress.total} steps, personalised for you.</p>
            </>
          ) : (
            <Loading />
          )}
          <Link to="/roadmap" className="btn btn-ink">Open full roadmap →</Link>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xl font-extrabold">Next steps</h3>
            <span className="hand text-xl text-ink-soft">tick them off ✓</span>
          </div>
          {roadmap.error && <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />}
          <div className="space-y-3">
            {open.slice(0, 4).map((t) => (
              <TaskItem
                key={t.id}
                task={t}
                onUpdated={(task, progress) =>
                  roadmap.setData((r) => r && { progress, tasks: r.tasks.map((x) => (x.id === task.id ? { ...x, status: task.status } : x)) })
                }
              />
            ))}
            {roadmap.data && open.length === 0 && <p className="text-ink-soft">All done — enjoy your new city! 🎉</p>}
          </div>
        </div>
      </section>

      {/* matching */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold">🤝 Students who can help you</h2>
            <p className="text-ink-soft">Pick what you need — we rank people by how well they can help with <i>that</i>.</p>
          </div>
          <Link to={`/people${need ? `?need=${need}` : ""}`} className="btn btn-sm">See all →</Link>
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

      {/* inbox + community */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-extrabold">📬 Inbox</h2>
            <Link to="/inbox" className="btn btn-sm">Open</Link>
          </div>
          {inbox.data && inbox.data.incoming.length + inbox.data.accepted.length === 0 && (
            <p className="text-sm text-ink-soft">No messages yet. Say hi to someone above!</p>
          )}
          <ul className="space-y-3">
            {inbox.data?.incoming.map((c) => (
              <li key={c.id} className="rounded-2xl border-2 border-ink bg-sun-soft p-3">
                <PersonLine profile={c.other} sub="wants to connect" />
                <p className="mt-2 line-clamp-2 text-sm">“{c.message}”</p>
              </li>
            ))}
            {inbox.data?.accepted.slice(0, 2).map((c) => (
              <li key={c.id}>
                <Link to={`/inbox?c=${c.id}`} className="block rounded-2xl border-2 border-ink/20 p-3 hover:border-ink">
                  <PersonLine link={false} profile={c.other} sub={c.last_message ? `${c.last_message.mine ? "You: " : ""}${c.last_message.body}` : "Say hello!"} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-extrabold">💬 Asked around {city}</h2>
            <Link to="/community" className="btn btn-sm">Community</Link>
          </div>
          <ul className="space-y-2">
            {questions.data?.slice(0, 4).map((q) => (
              <li key={q.id}>
                <Link to={`/community/${q.id}`} className="flex items-start gap-3 rounded-2xl p-2 hover:bg-paper">
                  <span className="text-xl">{QUESTION_CATEGORIES[q.category]?.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug">{q.title}</span>
                    <span className="text-xs text-ink-soft">
                      {q.answer_count} answers · {timeAgo(q.created_at)}
                    </span>
                  </span>
                  {q.status === "SOLVED" && <Chip color="mint">solved</Chip>}
                </Link>
              </li>
            ))}
          </ul>
          {need && (
            <Link to="/community?ask=1" className="btn btn-sm btn-sun mt-3">
              {NEED_META[need]?.emoji} Ask a question
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
