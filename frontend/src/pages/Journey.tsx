import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import JourneyStep from "../components/JourneyStep";
import QuestRow from "../components/quests/QuestRow";
import { Avatar, Chip, ErrorBox, Loading, ProgressRing, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { plural, t } from "../lib/i18n";
import { STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { EducationRecord, PhaseKey, PhaseSummary, Profile, Progress, QuestCard, Roadmap, Task, Wallet } from "../types";
import { LevelBar } from "./quests/Rewards";

const ACTIVE = ["OPEN", "JOINED", "IN_PROGRESS", "AWAITING_CONFIRMATION"];

/** The four phases of an arrival, A to Z (the backend decides which phase each step belongs to). */
const PHASE_META: Record<PhaseKey, { title: string; when: string; emoji: string }> = {
  before: { title: "Before you leave", when: "1 to 3 months before you arrive", emoji: "🧳" },
  arrival: { title: "Arrival week", when: "Your first days in {city}", emoji: "🛬" },
  first_month: { title: "First month", when: "Weeks 2 to 4", emoji: "🏙️" },
  settled: { title: "Settled in", when: "From your second month", emoji: "🎓" },
};
const LETTERS = ["A", "B", "C", "D"];

/**
 * Home = my journey: who I am, where I come from and where I'm heading (the profile), and the steps to settle
 * in, from A to Z — four phases in order, each step with the guides, people and forum that get it done. Then the
 * last stage, E: once settled, explore the city and the schools, and join quests.
 */
export default function Journey() {
  const { user } = useAuth();
  const roadmap = useApi<Roadmap>("/roadmap");
  const mine = useApi<{ to_confirm: QuestCard[]; created: QuestCard[]; joined: QuestCard[] }>("/quests/mine");
  const wallet = useApi<Wallet>(user?.role === "student" ? "/me/rewards" : null);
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
  const city = (user.arrival_stage === "before_arrival" ? user.city_destination : user.city_current) || t("your new city");

  const update = (task: Task, progress: Progress, phases: PhaseSummary[]) => {
    roadmap.setData((r) => r && { progress, phases, tasks: r.tasks.map((x) => (x.id === task.id ? { ...x, status: task.status } : x)) });
    if (task.status === "done") setJustDone(task.id);
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      const res = await api<Roadmap & { changes: { added: number; removed: number } }>("/roadmap/regenerate", { method: "POST" });
      roadmap.setData({ progress: res.progress, phases: res.phases, tasks: res.tasks });
      const { added, removed } = res.changes;
      toast(added || removed ? t("Journey updated: +{added} / −{removed} steps", { added, removed }) : t("Already up to date"), "🗺️");
    } finally {
      setBusy(false);
    }
  };

  const tasks = roadmap.data?.tasks ?? [];
  const phases = roadmap.data?.phases ?? [];
  const current = phases.find((p) => p.status === "current");
  // the step to focus on, in the current phase: one already started, else one whose earlier steps are done
  const held = tasks.find((x) => x.id === justDone);
  const inCurrent = tasks.filter((x) => x.phase === current?.key && x.status !== "done");
  const next = held ?? inCurrent.find((x) => x.status === "in_progress") ?? inCurrent.find((x) => x.after.every((a) => a.done)) ?? inCurrent[0];
  const toConfirm = mine.data?.to_confirm[0];
  const myQuests = mine.data
    ? [...mine.data.created, ...mine.data.joined.filter((q) => !mine.data!.created.some((c) => c.id === q.id))]
        .filter((q) => ACTIVE.includes(q.status))
        .slice(0, 4)
    : [];

  return (
    <div className="space-y-8">
      <Passport user={user} progress={roadmap.data?.progress} />

      <Road education={user.education} progress={roadmap.data?.progress} />

      {toConfirm && (
        <Link to={`/quests/${toConfirm.id}`} className="card card-hover flex flex-wrap items-center gap-3 bg-sun p-4">
          <span className="text-2xl">✍️</span>
          <span className="flex-1 font-bold">
            {t("{name} says “{title}” is done. Can you confirm?", { name: toConfirm.creator.full_name.split(" ")[0], title: toConfirm.title })}
          </span>
          <span className="btn btn-ink btn-sm">{t("Confirm →")}</span>
        </Link>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* the steps, A to Z */}
        <div className="space-y-6">
          {roadmap.loading && !roadmap.data && <Loading label={t("Drawing your journey…")} />}
          {roadmap.error && <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />}

          {roadmap.data && tasks.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-extrabold">🗂️ {t("Settling in {city}, from A to Z", { city })}</h2>
              <PhaseRail phases={phases} />
            </div>
          )}

          {roadmap.data && !current && <Settled allDone={tasks.length > 0} />}

          {phases.length > 0 && (
            <ol className="relative space-y-6 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-1 before:rounded before:bg-ink/15">
              {phases.map((p) => (
                <PhaseBlock
                  key={p.key}
                  phase={p}
                  letter={LETTERS[["before", "arrival", "first_month", "settled"].indexOf(p.key)]}
                  city={city}
                  tasks={tasks.filter((x) => x.phase === p.key)}
                  next={next}
                  onUpdated={update}
                />
              ))}
              <AfterSettling ready={!current} />
            </ol>
          )}

          {roadmap.data && (
            <p className="border-t-2 border-dashed border-ink/15 pt-4 text-sm text-ink-soft">
              {t("Your steps are built from your situation (rules, not AI). Situation changed?")}{" "}
              <Link to="/profile/edit" className="font-bold text-ink underline">{t("Edit it")}</Link> {t("then")}{" "}
              <button className="font-bold text-ink underline" onClick={regenerate} disabled={busy}>{t("refresh my steps")}</button>.
            </p>
          )}
        </div>

        {/* me: who I am, then (later in the journey) my quests and level */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <AboutMe user={user} />

          <section className="card-flat p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-extrabold">📌 {t("My quests")}</h2>
              <Link to="/quests?scope=mine" className="text-xs font-bold underline">{t("all")}</Link>
            </div>
            {myQuests.length > 0 ? (
              <div className="space-y-2">{myQuests.map((q) => <QuestRow key={q.id} q={q} />)}</div>
            ) : (
              <p className="text-sm text-ink-soft">
                {t("Quests come once you're settled in: coffees, sport, helping the next newcomers.")}{" "}
                <Link to="/quests" className="font-bold text-ink underline">{t("Have a look")}</Link>.
              </p>
            )}
          </section>

          {wallet.data && (
            <Link to="/rewards" className="card-flat block p-4 transition hover:bg-paper">
              <LevelBar level={wallet.data.level} />
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="mono font-bold">🪙 {t("{n} Campus Coins", { n: wallet.data.coins })}</span>
                {wallet.data.badges.map((b) => (
                  <span key={b.key} className="chip bg-sun-soft">{b.emoji} {t(b.label)}</span>
                ))}
              </div>
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}

/** A · B · C · D at a glance: where I am in the arrival. */
function PhaseRail({ phases }: { phases: PhaseSummary[] }) {
  return (
    <ol className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-2" aria-label={t("Phases")}>
      {phases.map((p, i) => {
        const meta = PHASE_META[p.key];
        const letter = LETTERS[["before", "arrival", "first_month", "settled"].indexOf(p.key)];
        return (
          <li key={p.key} className="flex items-center gap-1">
            {i > 0 && <span className="h-0.5 w-3 bg-ink/30 sm:w-5" aria-hidden />}
            <a
              href={`#phase-${p.key}`}
              aria-current={p.status === "current" ? "step" : undefined}
              className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold ${
                p.status === "current" ? "border-ink bg-sun shadow-pop-sm" : p.status === "done" ? "border-ink bg-mint-soft" : "border-ink/30 bg-white text-ink-soft"
              }`}
            >
              <span className="mono">{p.status === "done" ? "✓" : letter}</span>
              {t(meta.title)}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** One phase on the timeline: open when it is the current one, folded when done or still to come. */
function PhaseBlock({
  phase, letter, city, tasks, next, onUpdated,
}: {
  phase: PhaseSummary;
  letter: string;
  city: string;
  tasks: Task[];
  next?: Task;
  onUpdated: (task: Task, progress: Progress, phases: PhaseSummary[]) => void;
}) {
  const meta = PHASE_META[phase.key];
  const isCurrent = phase.status === "current";
  const [open, setOpen] = useState(isCurrent);
  const others = tasks.filter((x) => x !== next);
  const left = phase.total - phase.done;

  return (
    <li id={`phase-${phase.key}`} className="relative scroll-mt-24 pl-14">
      {/* the marker on the timeline */}
      <span
        className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-2 border-ink font-display text-lg font-extrabold ${
          phase.status === "done" ? "bg-mint" : isCurrent ? "bg-sun shadow-pop-sm" : "bg-white text-ink-soft"
        }`}
        aria-hidden
      >
        {phase.status === "done" ? "✓" : letter}
      </span>

      <button className="flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="min-w-0">
          <span className={`block font-display text-xl font-extrabold ${phase.status === "upcoming" ? "text-ink-soft" : ""}`}>
            {meta.emoji} {t(meta.title)}
          </span>
          <span className="block text-sm text-ink-soft">{t(meta.when, { city })}</span>
        </span>
        <span className="mono flex items-center gap-2 text-xs">
          {phase.status === "done"
            ? t("all done")
            : isCurrent
              ? plural(left, "{n} step left", "{n} steps left")
              : plural(phase.total, "{n} step", "{n} steps")}
          <span className={`inline-block transition ${open ? "rotate-180" : ""}`} aria-hidden>⌄</span>
        </span>
      </button>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full bg-mint transition-all" style={{ width: `${phase.total ? (100 * phase.done) / phase.total : 0}%` }} />
      </div>

      {open && (
        <div className="mt-4 space-y-2">
          {isCurrent && next && (
            <div className="pb-2">
              <div className="kicker mb-2 text-tomato">{t("Your next step")}</div>
              <JourneyStep key={next.id} task={next} onUpdated={onUpdated} featured />
            </div>
          )}
          {others.map((x) => <JourneyStep key={x.id} task={x} onUpdated={onUpdated} />)}
        </div>
      )}
      {!open && phase.status === "upcoming" && (
        <p className="mt-2 truncate text-sm text-ink-soft">{tasks.map((x) => x.title).join(" · ")}</p>
      )}
    </li>
  );
}

/**
 * E — after settling in: explore the city and the schools, then join the community through quests.
 * Not steps to tick: the doors that open once the paperwork is behind you.
 */
function AfterSettling({ ready }: { ready: boolean }) {
  return (
    <li id="phase-after" className="relative scroll-mt-24 pl-14">
      <span
        className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full border-2 border-ink font-display text-lg font-extrabold ${
          ready ? "bg-sun shadow-pop-sm" : "bg-white text-ink-soft"
        }`}
        aria-hidden
      >
        E
      </span>
      <div className={`block font-display text-xl font-extrabold ${ready ? "" : "text-ink-soft"}`}>🌟 {t("Explore & join in")}</div>
      <div className="text-sm text-ink-soft">{t("Once you're settled in")}</div>
      <div className={`mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 ${ready ? "" : "opacity-80"}`}>
        <Link to="/explore" className="card-flat block p-4 transition hover:-translate-y-0.5 hover:shadow-pop-sm">
          <div className="font-extrabold">🧭 {t("Explore")}</div>
          <p className="mt-1 text-sm text-ink-soft">{t("The schools on a map, the students in them, and the city guides.")}</p>
        </Link>
        <Link to="/quests" className="card-flat block p-4 transition hover:-translate-y-0.5 hover:shadow-pop-sm">
          <div className="font-extrabold">📌 {t("Quests")}</div>
          <p className="mt-1 text-sm text-ink-soft">{t("Coffees, sport, help for the next newcomers: student life, once the paperwork is done.")}</p>
        </Link>
      </div>
    </li>
  );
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
              <>{t("Getting ready for")} <span className="squiggle">{city || t("your new city")}</span></>
            ) : (
              <>{t("Your journey in")} <span className="squiggle">{city || t("town")}</span></>
            )}
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            {user.headline && <>{user.headline} · </>}
            📍 {user.city_current}
            {user.arrival_stage === "before_arrival" && user.city_destination && ` → ${user.city_destination}`} · {t("from {country}", { country: user.origin_country })}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Chip color="sky">{STATUS_LABEL.arrival_stage[user.arrival_stage]}</Chip>
            {user.housing_status === "looking" && <Chip color="tomato">{STATUS_LABEL.housing_status.looking}</Chip>}
            {user.internship_status === "looking" && <Chip color="sun">{STATUS_LABEL.internship_status.looking}</Chip>}
            {user.needs_visa && <Chip color="lilac">{t("Visa needed")}</Chip>}
            <Link to="/profile/edit" className="text-sm font-bold underline decoration-dotted underline-offset-2">{t("edit")}</Link>
          </div>
        </div>
        {progress && progress.total > 0 && (
          <div className="flex items-center gap-3">
            <ProgressRing percent={progress.percent} size={84} />
            <div className="text-sm">
              <div className="font-display text-lg font-extrabold">{t("{done} of {total}", { done: progress.done, total: progress.total })}</div>
              <div className="text-ink-soft">{t("steps done")}</div>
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

/** Past → Present → Future as one road; the A-to-Z steps happen at the "you are here" stop. */
function Road({ education, progress }: { education: EducationRecord[]; progress?: Progress }) {
  const pick = (s: EducationRecord["status"]) => education.filter((e) => e.status === s).slice(-1)[0];
  const stops = (["PAST", "CURRENT", "TARGET"] as const).map((s) => [s, pick(s)] as const).filter(([, e]) => e);
  if (stops.length === 0) {
    return (
      <Link to="/profile/edit" className="card-flat block border-dashed p-4 text-sm font-bold hover:bg-paper">
        🎓 {t("Add your schools (past, present, future) to draw your road →")}
      </Link>
    );
  }
  return (
    <section aria-label={t("My road")}>
      <h2 className="kicker mb-3 text-ink-soft">{t("My road")}</h2>
      {/* phones: a swipeable strip; wider screens: three stops side by side */}
      <ol
        ref={(el) => {
          // start the strip at "you are here"
          const here = el?.querySelector<HTMLElement>("[data-here]");
          if (el && here && el.scrollWidth > el.clientWidth && el.scrollLeft === 0) el.scrollLeft = here.parentElement!.offsetLeft - 16;
        }}
        className="relative -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:gap-2 md:overflow-visible md:px-0 md:pb-0"
      >
        {/* min-w-0 on each stop: it can shrink below its one-line text (truncated) instead of widening the row */}
        {stops.map(([status, e], i) => (
          <li key={status} className="flex w-[78%] min-w-0 shrink-0 snap-center items-center gap-2 md:w-auto md:flex-1 md:shrink">
            {i > 0 && <span className="hidden text-2xl text-ink-soft md:inline" aria-hidden>→</span>}
            <Link
              to={`/schools/${e!.school.id}`}
              data-here={status === "CURRENT" ? "" : undefined}
              className={`block min-w-0 flex-1 rounded-2xl border-2 border-ink p-3 transition hover:-translate-y-0.5 ${
                status === "CURRENT" ? "bg-sun-soft shadow-pop" : "bg-white"
              }`}
            >
              <span className={`kicker inline-block max-w-full truncate rounded px-1.5 py-0.5 align-top ${STOP[status].cls}`}>{t(STOP[status].label)}</span>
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
                  <span className="mono mt-1 block text-xs">{plural(progress.total - progress.done, "{n} step to settle in", "{n} steps to settle in")}</span>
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
  const seeking = user.tags.filter((x) => x.intent === "SEEKING");
  const interests = user.tags.filter((x) => x.intent === "INTERESTED_IN");
  return (
    <section className="card-flat space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-extrabold">🪪 {t("About me")}</h2>
        <Link to={`/profile/${user.id}`} className="text-xs font-bold underline">{t("public profile")}</Link>
      </div>
      {user.bio && <p className="hand text-xl leading-snug text-ink-soft">“{user.bio}”</p>}
      {seeking.length > 0 && (
        <div>
          <div className="kicker mb-1 text-ink-soft">🔎 {t("looking for help with")}</div>
          <div className="flex flex-wrap gap-1.5">{seeking.map((x) => <span key={x.slug} className="chip bg-tomato-soft">{t(x.label)}</span>)}</div>
        </div>
      )}
      {interests.length > 0 && (
        <div>
          <div className="kicker mb-1 text-ink-soft">✨ {t("interests")}</div>
          <div className="flex flex-wrap gap-1.5">{interests.map((x) => <span key={x.slug} className="chip bg-lilac-soft">{t(x.label)}</span>)}</div>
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
      <h2 className="text-2xl font-extrabold">🎉 {allDone ? t("Every step done") : t("You're settled in")}</h2>
      <p className="mt-1">{t("Newcomers are on the same road. Your experience can save them weeks.")}</p>
      {requests.length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="kicker text-ink-soft">{t("They're asking for help")}</div>
          {requests.map((q) => <QuestRow key={q.id} q={q} />)}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to="/explore" className="btn btn-ink">🧭 {t("Explore the city and the schools")}</Link>
        <Link to="/quests" className="btn">📌 {t("See the quest board")}</Link>
      </div>
    </section>
  );
}
