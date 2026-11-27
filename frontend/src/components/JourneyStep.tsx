import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { ITEM_KIND, dayText, priceText } from "../lib/handover";
import { COLOR_SOFT, TASK_CATEGORY_COLOR } from "../lib/meta";
import type { Progress, Task, TaskStatus } from "../types";
import QuestRow from "./quests/QuestRow";
import { Avatar, useToast } from "./ui";

/**
 * One step of the journey. Open, it holds everything that gets the step done: what students who leave
 * pass on (a room, a bike…), quests on the board, students who did it, a tip card, guides — and a
 * pre-filled quest to ask for help.
 */
export default function JourneyStep({
  task,
  onUpdated,
  featured = false,
}: {
  task: Task;
  onUpdated: (task: Task, progress: Progress) => void;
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
      const res = await api<{ task: Task; progress: Progress }>(`/roadmap/tasks/${task.id}`, { method: "PATCH", body: { status } });
      onUpdated({ ...task, status: res.task.status }, res.progress);
      if (status === "done") toast("Step done — on to the next one!", "🎉");
    } finally {
      setBusy(false);
    }
  };

  const askUrl = task.ask
    ? `/quests/new?${new URLSearchParams({ ...task.ask }).toString()}`
    : null;
  const hasHelp = task.handover_items.length > 0 || task.quests.length > 0 || task.helpers.length > 0 || task.knowledge.length > 0 || !!askUrl;
  const passedOn = task.handover_items[0];
  const meta = [
    task.status === "in_progress" && "in progress",
    passedOn && !done && `🔁 ${passedOn.handover.profile.full_name.split(" ")[0]}'s ${ITEM_KIND[passedOn.kind].label.toLowerCase()}`,
    task.due_date && !done && `due ${new Date(task.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
    task.quests.length > 0 && !done && `${task.quests.length} quest${task.quests.length > 1 ? "s" : ""} on the board`,
  ].filter(Boolean);

  return (
    <div className={`${featured ? "card" : "card-flat"} overflow-hidden ${done ? "opacity-70" : ""}`}>
      <div className={`flex items-center gap-3 ${featured ? "p-4 sm:p-5" : "p-3 sm:p-4"}`}>
        <button
          onClick={() => setStatus(done ? "todo" : "done")}
          disabled={busy}
          aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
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
            {task.category}
            {meta.length > 0 && ` · ${meta.join(" · ")}`}
          </span>
        </button>
        <button onClick={() => setOpen((o) => !o)} className="text-xl" aria-label={open ? "Hide details" : "Show details"}>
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
                      🧭 {task.link.label}
                    </Link>
                  </li>
                )}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              {done ? (
                <button className="btn btn-sm" onClick={() => setStatus("todo")} disabled={busy}>Undo</button>
              ) : (
                <>
                  <button className="btn btn-sm btn-mint" onClick={() => setStatus("done")} disabled={busy}>✓ Mark as done</button>
                  {task.status === "todo" && (
                    <button className="btn btn-sm" onClick={() => setStatus("in_progress")} disabled={busy}>I've started</button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* who and what can help */}
          {!done && hasHelp && (
            <div className="space-y-4">
              {task.handover_items.length > 0 && (
                <div>
                  <div className="kicker mb-2 text-ink-soft">🔁 Passed on by students who leave</div>
                  <div className="space-y-2">
                    {task.handover_items.map((i) => (
                      <Link
                        key={i.id}
                        to={`/handovers/${i.handover.id}`}
                        className="flex items-center gap-3 rounded-xl border-2 border-ink bg-mint-soft p-2.5 transition hover:-translate-y-0.5 hover:shadow-pop-sm"
                      >
                        <Avatar profile={i.handover.profile} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{ITEM_KIND[i.kind].emoji} {i.title}</span>
                          <span className="mono block truncate text-xs text-ink-soft">
                            {i.handover.profile.full_name.split(" ")[0]} leaves {dayText(i.handover.leaving_on)} · {priceText(i)}
                          </span>
                        </span>
                        {i.my_request ? <span className="kicker shrink-0 rounded bg-sun px-1.5 py-0.5">asked</span> : <span aria-hidden>→</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {task.quests.length > 0 && (
                <div>
                  <div className="kicker mb-2 text-ink-soft">On the quest board</div>
                  <div className="space-y-2">{task.quests.map((q) => <QuestRow key={q.id} q={q} />)}</div>
                </div>
              )}
              {task.knowledge.map((k) => (
                <Link key={k.id} to={`/knowledge/${k.id}`} className="block rounded-xl border-2 border-dashed border-ink bg-sun-soft p-3 hover:bg-sun">
                  <div className="kicker text-ink-soft">📒 tips from students who did it</div>
                  <div className="text-sm font-bold">{k.title}</div>
                </Link>
              ))}
              {task.helpers.length > 0 && (
                <div>
                  <div className="kicker mb-2 text-ink-soft">Students who can help</div>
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
                <Link to={askUrl} state={{ stepTitle: task.title }} className="btn btn-sun w-full whitespace-normal">
                  📌 Ask the community for help
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
