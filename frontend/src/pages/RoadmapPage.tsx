import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import TaskItem from "../components/TaskItem";
import { ErrorBox, Loading, PageHeader, ProgressRing, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Roadmap } from "../types";

type Filter = "all" | "open" | "done";

export default function RoadmapPage() {
  const { user } = useAuth();
  const { data, setData, error, loading, reload } = useApi<Roadmap>("/roadmap");
  const [filter, setFilter] = useState<Filter>("open");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const regenerate = async () => {
    setBusy(true);
    try {
      const res = await api<Roadmap & { changes: { added: number; removed: number } }>("/roadmap/regenerate", { method: "POST" });
      setData({ progress: res.progress, tasks: res.tasks });
      const { added, removed } = res.changes;
      toast(added || removed ? `Roadmap updated: +${added} / −${removed}` : "Already up to date", "🗺️");
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || !user) return null;

  const tasks = data.tasks.filter((t) => (filter === "all" ? true : filter === "done" ? t.status === "done" : t.status !== "done"));
  const byCategory = tasks.reduce<Record<string, typeof tasks>>((acc, t) => {
    (acc[t.category] ||= []).push(t);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader kicker="step by step" title="My roadmap" emoji="🗺️">
        Your journey turned into concrete actions. Each step comes with guides and students who already did it.
      </PageHeader>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card flex flex-col items-center gap-3 bg-mint-soft p-6 text-center">
            <ProgressRing percent={data.progress.percent} size={150} label={`${data.progress.done}/${data.progress.total} done`} />
            <p className="text-sm">
              <b>{data.progress.in_progress}</b> in progress · <b>{data.progress.total - data.progress.done}</b> left
            </p>
          </div>
          <div className="card-flat space-y-2 p-4 text-sm">
            <div className="hand text-xl text-tomato">built from your situation</div>
            <div>📍 {STATUS_LABEL.arrival_stage[user.arrival_stage]}</div>
            <div>🏠 {STATUS_LABEL.housing_status[user.housing_status]}</div>
            <div>💼 {STATUS_LABEL.internship_status[user.internship_status]}</div>
            <div>🌍 {user.is_international ? `International student${user.needs_visa ? " (visa needed)" : ""}` : "Local student"}</div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link to="/profile/edit" className="btn btn-sm">✏️ Change</Link>
              <button className="btn btn-sm btn-sun" onClick={regenerate} disabled={busy}>
                🔄 Refresh
              </button>
            </div>
            <p className="pt-1 text-xs text-ink-soft">Rules, not AI: finished steps are always kept.</p>
          </div>
        </aside>

        <section>
          <div className="mb-5 flex gap-2">
            {(["open", "done", "all"] as Filter[]).map((f) => (
              <button key={f} className={`btn btn-sm ${filter === f ? "btn-ink" : ""}`} onClick={() => setFilter(f)}>
                {f === "open" ? "To do" : f === "done" ? "Done ✓" : "Everything"}
              </button>
            ))}
          </div>
          {tasks.length === 0 && <p className="text-ink-soft">Nothing here. 🌤️</p>}
          <div className="space-y-8">
            {Object.entries(byCategory).map(([cat, list]) => (
              <div key={cat}>
                <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold">
                  <span>{list[0].emoji}</span> {cat}
                </h2>
                <div className="space-y-3">
                  {list.map((t) => (
                    <TaskItem
                      key={t.id}
                      task={t}
                      onUpdated={(task, progress) =>
                        setData((r) => r && { progress, tasks: r.tasks.map((x) => (x.id === task.id ? { ...x, status: task.status } : x)) })
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
