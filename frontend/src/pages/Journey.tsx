import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import ArrivalForm from "../components/handover/ArrivalForm";
import HandoverSheet from "../components/handover/HandoverSheet";
import JourneyStep from "../components/JourneyStep";
import QuestRow from "../components/quests/QuestRow";
import { Avatar, Chip, ErrorBox, Loading, ProgressRing, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { fromNow } from "../lib/handover";
import { STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Arrival, EducationRecord, Handover, Profile, Progress, QuestCard, Roadmap, Task, Wallet } from "../types";
import { LevelBar } from "./quests/Rewards";

const ACTIVE = ["OPEN", "JOINED", "IN_PROGRESS", "AWAITING_CONFIRMATION"];

/**
 * Home = my journey: who I am, where I come from and where I'm heading (the profile),
 * the student whose life I can take over when I arrive (the handover), and the steps to get there
 * (the roadmap). Every step carries what leaving students pass on, quests, people, tips and guides.
 */
export default function Journey() {
  const { user } = useAuth();
  const roadmap = useApi<Roadmap>("/roadmap");
  const mine = useApi<{ to_confirm: QuestCard[]; created: QuestCard[]; joined: QuestCard[] }>("/quests/mine");
  const wallet = useApi<Wallet>(user?.role === "student" ? "/me/rewards" : null);
  const handover = useApi<{ handover: Handover | null; pending: number; arrival: Arrival | null }>(
    user?.role === "student" ? "/handovers/mine" : null);
  const [busy, setBusy] = useState(false);
  // a step just ticked stays in focus for a moment, so the next one does not slide under the cursor
  // (otherwise a double-click ticks two steps)
  const [justDone, setJustDone] = useState<number | null>(null);
  const toast = useToast();

  useEffect(() => {
    if (justDone === null) return;
    const timer = setTimeout(() => setJustDone(null), 1500);
    return () => clearTimeout(timer);
  }, [justDone]);

  if (!user) return null;

  const update = (task: Task, progress: Progress) => {
    roadmap.setData((r) => r && { progress, tasks: r.tasks.map((x) => (x.id === task.id ? { ...x, status: task.status } : x)) });
    if (task.status === "done") setJustDone(task.id);
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      const res = await api<Roadmap & { changes: { added: number; removed: number } }>("/roadmap/regenerate", { method: "POST" });
      roadmap.setData({ progress: res.progress, tasks: res.tasks });
      const { added, removed } = res.changes;
      toast(added || removed ? `Journey updated: +${added} / −${removed} steps` : "Already up to date", "🗺️");
    } finally {
      setBusy(false);
    }
  };

  const tasks = roadmap.data?.tasks ?? [];
  const open = tasks.filter((t) => t.status !== "done");
  const done = tasks.filter((t) => t.status === "done");
  // the step to focus on: one already started, otherwise the first one left
  const held = tasks.find((t) => t.id === justDone);
  const next = held ?? open.find((t) => t.status === "in_progress") ?? open[0];
  const later = open.filter((t) => t !== next);
  const doneList = done.filter((t) => t !== next);
  const toConfirm = mine.data?.to_confirm[0];
  const myQuests = mine.data
    ? [...mine.data.created, ...mine.data.joined.filter((q) => !mine.data!.created.some((c) => c.id === q.id))]
        .filter((q) => ACTIVE.includes(q.status))
        .slice(0, 4)
    : [];

  return (
    <div className="space-y-8">
      <Passport user={user} progress={roadmap.data?.progress} />

      {handover.data && <HandoverOnHome user={user} mine={handover.data} />}

      <Road education={user.education} progress={roadmap.data?.progress} />

      {toConfirm && (
        <Link to={`/quests/${toConfirm.id}`} className="card card-hover flex flex-wrap items-center gap-3 bg-sun p-4">
          <span className="text-2xl">✍️</span>
          <span className="flex-1 font-bold">
            {toConfirm.creator.full_name.split(" ")[0]} says “{toConfirm.title}” is done. Can you confirm?
          </span>
          <span className="btn btn-ink btn-sm">Confirm →</span>
        </Link>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* the steps */}
        <div className="space-y-8">
          {roadmap.loading && !roadmap.data && <Loading label="Drawing your journey…" />}
          {roadmap.error && <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />}

          {roadmap.data && !next && <Settled allDone={tasks.length > 0} />}

          {next && (
            <section>
              <h2 className="kicker mb-3 text-tomato">Your next step</h2>
              <JourneyStep key={next.id} task={next} onUpdated={update} featured />
            </section>
          )}

          {later.length > 0 && (
            <section>
              <h2 className="kicker mb-3 text-ink-soft">Coming up · {later.length}</h2>
              <div className="space-y-2">
                {later.map((t) => <JourneyStep key={t.id} task={t} onUpdated={update} />)}
              </div>
            </section>
          )}

          {doneList.length > 0 && (
            <details>
              <summary className="kicker cursor-pointer text-ink-soft">Done · {doneList.length} ✓</summary>
              <div className="mt-3 space-y-2">
                {doneList.map((t) => <JourneyStep key={t.id} task={t} onUpdated={update} />)}
              </div>
            </details>
          )}

          {roadmap.data && (
            <p className="border-t-2 border-dashed border-ink/15 pt-4 text-sm text-ink-soft">
              Your steps are built from your situation (rules, not AI). Situation changed?{" "}
              <Link to="/profile/edit" className="font-bold text-ink underline">Edit it</Link> then{" "}
              <button className="font-bold text-ink underline" onClick={regenerate} disabled={busy}>refresh my steps</button>.
            </p>
          )}
        </div>

        {/* me: quests under way, progress, who I am */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="card-flat p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-extrabold">📌 My quests</h2>
              <Link to="/quests?scope=mine" className="text-xs font-bold underline">all</Link>
            </div>
            {myQuests.length > 0 ? (
              <div className="space-y-2">{myQuests.map((q) => <QuestRow key={q.id} q={q} />)}</div>
            ) : (
              <p className="text-sm text-ink-soft">
                Nothing under way. Open a step and <b>ask the community</b>, or{" "}
                <Link to="/quests" className="font-bold text-ink underline">browse the board</Link>.
              </p>
            )}
          </section>

          {wallet.data && (
            <Link to="/rewards" className="card-flat block p-4 transition hover:bg-paper">
              <LevelBar level={wallet.data.level} />
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="mono font-bold">🪙 {wallet.data.coins} Campus Coins</span>
                {wallet.data.badges.map((b) => (
                  <span key={b.key} className="chip bg-sun-soft">{b.emoji} {b.label}</span>
                ))}
              </div>
            </Link>
          )}

          {handover.data && !handover.data.handover && user.arrival_stage === "settled" && (
            <Link to="/handovers/mine" className="card-flat block bg-mint-soft p-4 transition hover:bg-mint">
              <h2 className="font-extrabold">🛫 Leaving at the end of the semester?</h2>
              <p className="mt-1 text-sm">Someone arrives the week you leave. Pass on your room, your bike and your tips →</p>
            </Link>
          )}

          <AboutMe user={user} />
        </aside>
      </div>
    </div>
  );
}

/**
 * The handover, where it matters most:
 * - leaving: my handover and the requests waiting for an answer;
 * - arriving: the student who leaves just before I arrive, and what they pass on;
 * - arriving without a date yet: ask for it (the date is what makes the match).
 */
function HandoverOnHome({ user, mine }: { user: Profile; mine: { handover: Handover | null; pending: number; arrival: Arrival | null } }) {
  const arriving = user.arrival_stage !== "settled";
  const match = useApi<{ handover: Handover | null }>(arriving && !mine.handover ? "/handovers/match" : null);

  if (mine.handover) {
    const h = mine.handover;
    return (
      <Link to="/handovers/mine" className="card card-hover flex flex-wrap items-center gap-4 bg-mint-soft p-5">
        <span className="text-4xl">🛫</span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-xl font-extrabold">You leave {h.city} {fromNow(h.leaving_on)}</div>
          <div className="text-sm">
            {h.items_available} of {h.items_total} things still to pass on
            {mine.pending > 0 && <> · <b>{mine.pending} newcomer{mine.pending > 1 ? "s" : ""} asked to take something over</b></>}
          </div>
        </div>
        <span className="btn btn-ink btn-sm">{mine.pending > 0 ? "Answer →" : "My handover →"}</span>
      </Link>
    );
  }
  if (match.data?.handover) {
    return (
      <HandoverSheet
        h={match.data.handover}
        limit={3}
        kicker="🔁 your handover match"
        onChange={(h) => match.setData({ handover: h })}
      />
    );
  }
  if (arriving && match.data && !mine.arrival?.arriving_on) {
    return (
      <section className="card bg-sky-soft p-5">
        <h2 className="font-display text-xl font-extrabold">🛬 When do you arrive?</h2>
        <p className="mb-3 mt-1 text-sm">Students leave {user.city_destination || user.city_current} every week. Your date finds the one whose room, bike and tips you can take over.</p>
        <ArrivalForm arrival={mine.arrival} onSaved={() => match.reload()} />
      </section>
    );
  }
  return null;
}

/** Who I am, at a glance — the top of my profile. */
function Passport({ user, progress }: { user: Profile; progress?: Progress }) {
  const firstName = user.full_name.split(" ")[0];
  const city = user.arrival_stage === "before_arrival" ? user.city_destination : user.city_current;
  return (
    <section className="card tape relative p-5 sm:p-7" style={{ ["--tape" as any]: "var(--color-sky)" }}>
      <div className="flex flex-wrap items-center gap-5">
        <span className="hidden sm:block"><Avatar profile={user} size="xl" /></span>
        <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
          <div className="flex items-center gap-3">
            <span className="sm:hidden"><Avatar profile={user} size="md" /></span>
            <span className="hand text-2xl text-tomato">salut {firstName} !</span>
          </div>
          <h1 className="text-[1.75rem] font-extrabold leading-tight sm:text-4xl">
            {user.arrival_stage === "before_arrival" ? (
              <>Getting ready for <span className="squiggle">{city || "your new city"}</span></>
            ) : (
              <>Your journey in <span className="squiggle">{city || "town"}</span></>
            )}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {user.headline && <>{user.headline} · </>}
            📍 {user.city_current}
            {user.arrival_stage === "before_arrival" && user.city_destination && ` → ${user.city_destination}`} · from {user.origin_country}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Chip color="sky">{STATUS_LABEL.arrival_stage[user.arrival_stage]}</Chip>
            {user.housing_status === "looking" && <Chip color="tomato">{STATUS_LABEL.housing_status.looking}</Chip>}
            {user.internship_status === "looking" && <Chip color="sun">{STATUS_LABEL.internship_status.looking}</Chip>}
            {user.needs_visa && <Chip color="lilac">Visa needed</Chip>}
            <Link to="/profile/edit" className="text-sm font-bold underline decoration-dotted underline-offset-2">edit</Link>
          </div>
        </div>
        {progress && progress.total > 0 && (
          <div className="flex items-center gap-3">
            <ProgressRing percent={progress.percent} size={84} />
            <div className="text-sm">
              <div className="font-display text-lg font-extrabold">{progress.done} of {progress.total}</div>
              <div className="text-ink-soft">steps done</div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

const STOP = {
  PAST: { label: "where I come from", cls: "bg-paper-2" },
  CURRENT: { label: "you are here", cls: "bg-sun" },
  TARGET: { label: "where I'm heading", cls: "bg-lilac" },
} as const;

/** Past → Present → Future as one road; the roadmap steps happen at the "you are here" stop. */
function Road({ education, progress }: { education: EducationRecord[]; progress?: Progress }) {
  const pick = (s: EducationRecord["status"]) => education.filter((e) => e.status === s).slice(-1)[0];
  const stops = (["PAST", "CURRENT", "TARGET"] as const).map((s) => [s, pick(s)] as const).filter(([, e]) => e);
  if (stops.length === 0) {
    return (
      <Link to="/profile/edit" className="card-flat block border-dashed p-4 text-sm font-bold hover:bg-paper">
        🎓 Add your schools (past, present, future) to draw your road →
      </Link>
    );
  }
  return (
    <section aria-label="My road">
      <h2 className="kicker mb-3 text-ink-soft">My road</h2>
      {/* phones: a swipeable strip; wider screens: three stops side by side */}
      <ol
        ref={(el) => {
          // start the strip at "you are here"
          const here = el?.querySelector<HTMLElement>("[data-here]");
          if (el && here && el.scrollWidth > el.clientWidth && el.scrollLeft === 0) el.scrollLeft = here.parentElement!.offsetLeft - 16;
        }}
        className="relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:gap-2 md:overflow-visible md:px-0 md:pb-0"
      >
        {stops.map(([status, e], i) => (
          <li key={status} className="flex w-[78%] shrink-0 snap-center items-center gap-2 md:w-auto md:flex-1 md:shrink">
            {i > 0 && <span className="hidden text-2xl text-ink-soft md:inline" aria-hidden>→</span>}
            <Link
              to={`/schools/${e!.school.id}`}
              data-here={status === "CURRENT" ? "" : undefined}
              className={`block min-w-0 flex-1 rounded-2xl border-2 border-ink p-3 transition hover:-translate-y-0.5 ${
                status === "CURRENT" ? "bg-sun-soft shadow-pop" : "bg-white"
              }`}
            >
              <span className={`kicker rounded px-1.5 py-0.5 ${STOP[status].cls}`}>{STOP[status].label}</span>
              <span className="mt-2 flex items-center gap-2 font-display text-lg font-extrabold">
                <span>{e!.school.emoji}</span>
                <span className="truncate">{e!.school.short_name}</span>
              </span>
              <span className="block truncate text-sm">{e!.programme}</span>
              <span className="block text-xs text-ink-soft">
                {e!.school.city}
                {e!.start_year && ` · ${e!.start_year}${e!.end_year ? `–${e!.end_year}` : ""}`}
              </span>
              {status === "CURRENT" && progress && progress.total > 0 && (
                <span className="mt-2 block">
                  <span className="block h-2 overflow-hidden rounded-full border-2 border-ink bg-white">
                    <span className="block h-full bg-mint" style={{ width: `${progress.percent}%` }} />
                  </span>
                  <span className="mono mt-1 block text-xs">{progress.total - progress.done} steps to settle in</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Bio, needs and interests — what other students see on my profile. */
function AboutMe({ user }: { user: Profile }) {
  const seeking = user.tags.filter((t) => t.intent === "SEEKING");
  const interests = user.tags.filter((t) => t.intent === "INTERESTED_IN");
  return (
    <section className="card-flat space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-extrabold">🪪 About me</h2>
        <Link to={`/profile/${user.id}`} className="text-xs font-bold underline">public profile</Link>
      </div>
      {user.bio && <p className="hand text-xl leading-snug text-ink-soft">“{user.bio}”</p>}
      {seeking.length > 0 && (
        <div>
          <div className="kicker mb-1 text-ink-soft">🔎 looking for help with</div>
          <div className="flex flex-wrap gap-1.5">{seeking.map((t) => <span key={t.slug} className="chip bg-tomato-soft">{t.label}</span>)}</div>
        </div>
      )}
      {interests.length > 0 && (
        <div>
          <div className="kicker mb-1 text-ink-soft">✨ interests</div>
          <div className="flex flex-wrap gap-1.5">{interests.map((t) => <span key={t.slug} className="chip bg-lilac-soft">{t.label}</span>)}</div>
        </div>
      )}
      {user.languages.length > 0 && <p className="text-sm">🗣️ {user.languages.join(", ")}</p>}
    </section>
  );
}

/** Nothing left to do: the journey turns towards helping the next newcomers. */
function Settled({ allDone }: { allDone: boolean }) {
  const board = useApi<{ quests: QuestCard[] }>("/quests?scope=nearby");
  const requests = board.data?.quests.filter((q) => q.mode === "request" && !q.my_role).slice(0, 4) ?? [];
  return (
    <section className="card bg-mint-soft p-6">
      <h2 className="text-2xl font-extrabold">🎉 {allDone ? "Every step done" : "You're settled in"}</h2>
      <p className="mt-1">Newcomers are on the same road. Your experience can save them weeks.</p>
      {requests.length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="kicker text-ink-soft">They're asking for help</div>
          {requests.map((q) => <QuestRow key={q.id} q={q} />)}
        </div>
      )}
      <Link to="/quests" className="btn btn-ink mt-5">See the whole quest board →</Link>
    </section>
  );
}
