import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { COLOR_SOFT, TASK_CATEGORY_COLOR } from "../lib/meta";
import type { Progress, Task, TaskStatus } from "../types";
import { Avatar, useToast } from "./ui";

const NEXT: Record<TaskStatus, TaskStatus> = { todo: "in_progress", in_progress: "done", done: "todo" };
const STATUS_UI: Record<TaskStatus, { label: string; cls: string }> = {
  todo: { label: "To do", cls: "bg-white" },
  in_progress: { label: "In progress", cls: "bg-sun" },
  done: { label: "Done", cls: "bg-mint" },
};

export default function TaskItem({
  task,
  onUpdated,
  expandable = true,
  defaultOpen = false,
}: {
  task: Task;
  onUpdated: (task: Task, progress: Progress) => void;
  expandable?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const color = TASK_CATEGORY_COLOR[task.category] ?? "sun";
  const done = task.status === "done";

  const setStatus = async (status: TaskStatus) => {
    setBusy(true);
    try {
      const res = await api<{ task: Task; progress: Progress }>(`/roadmap/tasks/${task.id}`, {
        method: "PATCH",
        body: { status },
      });
      onUpdated({ ...task, status: res.task.status }, res.progress);
      if (status === "done") toast("Nice one! Task done", "🎉");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`card-flat overflow-hidden transition ${done ? "opacity-70" : ""}`}>
      <div className="flex items-center gap-3 p-3 sm:p-4">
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
        <button
          className="min-w-0 flex-1 text-left"
          onClick={() => expandable && setOpen((o) => !o)}
          aria-expanded={expandable ? open : undefined}
        >
          <span className={`block font-bold ${done ? "line-through decoration-2" : ""}`}>{task.title}</span>
          <span className="block text-xs text-ink-soft">
            {task.category}
            {task.due_date && !done && ` · due ${new Date(task.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}
            {task.helpers.length > 0 && !done && ` · ${task.helpers.length} students can help`}
          </span>
        </button>
        <button
          className={`chip ${STATUS_UI[task.status].cls} hidden cursor-pointer sm:inline-flex`}
          onClick={() => setStatus(NEXT[task.status])}
          disabled={busy}
          title="Click to change status"
        >
          {STATUS_UI[task.status].label}
        </button>
        {expandable && (
          <button onClick={() => setOpen((o) => !o)} className="text-xl" aria-label="Show details">
            <span className={`inline-block transition ${open ? "rotate-180" : ""}`}>⌄</span>
          </button>
        )}
      </div>

      {open && (
        <div className="animate-pop-in grid grid-cols-1 gap-4 border-t-2 border-dashed border-ink/20 bg-paper/60 p-4 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm">{task.description}</p>
            <div className="flex flex-wrap gap-2">
              {(["todo", "in_progress", "done"] as TaskStatus[]).map((s) => (
                <button
                  key={s}
                  className={`btn btn-sm ${task.status === s ? STATUS_UI[s].cls + " -rotate-1" : "bg-white"}`}
                  onClick={() => setStatus(s)}
                  disabled={busy || task.status === s}
                >
                  {STATUS_UI[s].label}
                </button>
              ))}
            </div>
            {task.resources.length > 0 && (
              <div>
                <div className="hand text-xl text-tomato">useful guides</div>
                <ul className="mt-1 space-y-1">
                  {task.resources.map((r) => (
                    <li key={r.slug}>
                      <Link to={`/resources/${r.slug}`} className="text-sm font-bold underline decoration-sun decoration-4 underline-offset-2">
                        {r.emoji} {r.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {task.helpers.length > 0 && (
            <div>
              <div className="hand text-xl text-tomato">students who can help</div>
              <ul className="mt-2 space-y-2">
                {task.helpers.map((h) => (
                  <li key={h.profile.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-white p-2">
                    <Avatar profile={h.profile} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/profile/${h.profile.id}`} className="block truncate text-sm font-bold hover:underline">
                        {h.profile.full_name} <span className="font-normal text-ink-soft">· {Math.round(h.score * 100)}%</span>
                      </Link>
                      <div className="truncate text-xs text-ink-soft">{h.reasons[0]}</div>
                    </div>
                  </li>
                ))}
              </ul>
              {task.need && (
                <Link to={`/people?need=${task.need}`} className="btn btn-sm mt-3">
                  See everyone who can help →
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
