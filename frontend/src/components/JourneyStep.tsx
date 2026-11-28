import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { dateLocale, t } from "../lib/i18n";
import { COLOR_SOFT, TASK_CATEGORY_COLOR } from "../lib/meta";
import type { PhaseSummary, Progress, Task, TaskStatus } from "../types";
import { Avatar, useToast } from "./ui";

/**
 * One step of the journey. Open, it holds everything that gets the step done: the guides, students who did it,
 * and a pre-filled forum question when stuck. (Quests come later, once settled in: see the Quests page.)
 */
export default function JourneyStep({
  task,
  onUpdated,
  featured = false,
}: {
  task: Task;
  onUpdated: (task: Task, progress: Progress, phases: PhaseSummary[]) => void;
  featured?: boolean;
}) {
  const [open, setOpen] = useState(featured);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const color = TASK_CATEGORY_COLOR[task.category] ?? "sun";
  const done = task.status === "done";

  const setStatus = async (status: TaskStatus) => {
    setBusy(true);
    try {
      const res = await api<{ task: Task; progress: Progress; phases: PhaseSummary[] }>(`/roadmap/tasks/${task.id}`, { method: "PATCH", body: { status } });
      onUpdated({ ...task, status: res.task.status }, res.progress, res.phases);
      if (status === "done") toast(t("Step done — on to the next one!"), "🎉");
    } finally {
      setBusy(false);
    }
  };

  const askUrl = task.ask
    ? `/community?${new URLSearchParams({ ask: "1", category: task.ask.category, title: t(task.ask.title) }).toString()}`
    : null;
  const waitingFor = task.after.filter((a) => !a.done);
  const hasHelp = task.helpers.length > 0 || !!askUrl;
  const meta = [
    task.status === "in_progress" && t("in progress"),
    !done && waitingFor.length > 0 && `⏳ ${t("after: {steps}", { steps: waitingFor.map((a) => a.title).join(", ") })}`,
    task.due_date && !done && t("due {date}", { date: new Date(task.due_date).toLocaleDateString(dateLocale(), { day: "numeric", month: "short" }) }),
  ].filter(Boolean);

  return (
    <div className={`${featured ? "card" : "card-flat"} overflow-hidden ${done ? "opacity-70" : ""}`}>
      <div className={`flex items-center gap-3 ${featured ? "p-4 sm:p-5" : "p-3 sm:p-4"}`}>
        <button
          onClick={() => setStatus(done ? "todo" : "done")}
          disabled={busy}
          aria-label={done ? t("Mark \"{title}\" as not done", { title: task.title }) : t("Mark \"{title}\" as done", { title: task.title })}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl border-2 border-ink text-lg font-extrabold shadow-pop-sm transition active:translate-y-0.5 ${
            done ? "bg-mint" : "bg-white hover:bg-mint-soft"
          }`}
        >
          {done ? "✓" : ""}
        </button>
        <span className={`hidden h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-ink text-xl sm:grid ${COLOR_SOFT[color]}`}>
          {task.emoji}
        </span>
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className={`block font-bold ${featured ? "font-display text-xl sm:text-2xl" : ""} ${done ? "line-through decoration-2" : ""}`}>
            {task.title}
          </span>
          <span className="block text-xs text-ink-soft">
            {task.category_label}
            {meta.length > 0 && ` · ${meta.join(" · ")}`}
          </span>
        </button>
        <button onClick={() => setOpen((o) => !o)} className="text-xl" aria-label={open ? t("Hide details") : t("Show details")}>
          <span className={`inline-block transition ${open ? "rotate-180" : ""}`}>⌄</span>
        </button>
      </div>

      {open && (
        <div className="animate-pop-in grid grid-cols-1 gap-5 border-t-2 border-dashed border-ink/20 bg-paper/60 p-4 sm:p-5 md:grid-cols-2">
          {/* what to do */}
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">{task.description}</p>
            {(task.resources.length > 0 || task.link) && (
              <ul className="space-y-1">
                {task.resources.map((r) => (
                  <li key={r.slug}>
                    <Link to={`/resources/${r.slug}`} className="text-sm font-bold underline decoration-sun decoration-4 underline-offset-2">
                      {r.emoji} {r.title}
                    </Link>
                  </li>
                ))}
                {task.link && (
                  <li>
                    <Link to={task.link.to} className="text-sm font-bold underline decoration-sky decoration-4 underline-offset-2">
                      🧭 {t(task.link.label)}
                    </Link>
                  </li>
                )}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              {done ? (
                <button className="btn btn-sm" onClick={() => setStatus("todo")} disabled={busy}>{t("Undo")}</button>
              ) : (
                <>
                  <button className="btn btn-sm btn-mint" onClick={() => setStatus("done")} disabled={busy}>✓ {t("Mark as done")}</button>
                  {task.status === "todo" && (
                    <button className="btn btn-sm" onClick={() => setStatus("in_progress")} disabled={busy}>{t("I've started")}</button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* who and what can help */}
          {!done && hasHelp && (
            <div className="space-y-4">
              {task.helpers.length > 0 && (
                <div>
                  <div className="kicker mb-2 text-ink-soft">{t("Students who can help")}</div>
                  <div className="flex flex-wrap gap-2">
                    {task.helpers.map((h) => (
                      <Link
                        key={h.profile.id}
                        to={`/profile/${h.profile.id}`}
                        title={h.reasons[0]}
                        className="flex items-center gap-2 rounded-full border-2 border-ink bg-white py-1 pl-1 pr-3 text-sm font-bold hover:bg-paper"
                      >
                        <Avatar profile={h.profile} size="sm" />
                        {h.profile.full_name.split(" ")[0]}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {askUrl && (
                <Link to={askUrl} className="btn btn-sun w-full whitespace-normal">
                  💬 {t("Ask the forum")}
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
