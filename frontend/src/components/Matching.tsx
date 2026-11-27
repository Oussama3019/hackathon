import { useState } from "react";
import { Link } from "react-router-dom";
import { COLOR_BG, NEED_META } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Recommendation } from "../types";
import ConnectButton from "./ConnectButton";
import { Avatar, Empty, ErrorBox, Loading, ScoreSticker } from "./ui";

export function NeedPicker({ value, onChange }: { value: string; onChange: (n: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="What do you need help with?">
      {Object.entries(NEED_META).map(([key, n]) => {
        const active = key === value;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`btn btn-sm ${active ? COLOR_BG[n.color] + " -rotate-2" : ""}`}
          >
            <span>{n.emoji}</span>
            {n.label}
          </button>
        );
      })}
    </div>
  );
}

export function RecommendationCard({ rec, need, compact = false }: { rec: Recommendation; need: string; compact?: boolean }) {
  const [connection, setConnection] = useState(rec.connection);
  const p = rec.profile;
  return (
    <article className="card card-hover animate-pop-in flex flex-col gap-4 p-5">
      <div className="flex items-start gap-3">
        <Avatar profile={p} size="lg" />
        <div className="min-w-0 flex-1">
          <Link to={`/profile/${p.id}`} className="font-display text-xl font-extrabold hover:underline">
            {p.full_name}
          </Link>
          <div className="text-sm text-ink-soft">
            {p.current_school ? `${p.current_school.short_name} · ` : ""}
            {p.city_current}
          </div>
        </div>
        <ScoreSticker percent={rec.percent} />
      </div>
      <div>
        <div className="hand text-xl text-tomato">Recommended because…</div>
        <ul className="mt-1 space-y-1">
          {rec.reasons.slice(0, compact ? 3 : 5).map((r) => (
            <li key={r} className="flex gap-2 text-sm">
              <span className="text-mint">✔</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <ConnectButton profile={p} connection={connection} need={need} onChange={setConnection} size="sm" />
        <Link to={`/profile/${p.id}`} className="btn btn-sm">
          View profile
        </Link>
      </div>
    </article>
  );
}

export function RecommendationList({
  need,
  limit,
  compact,
  cols = 3,
}: {
  need: string;
  limit?: number;
  compact?: boolean;
  cols?: 2 | 3;
}) {
  const { data, error, loading, reload } = useApi<{ need: string; results: Recommendation[] }>(
    `/recommendations?need=${need}`
  );
  if (loading && !data) return <Loading label="Finding your people…" />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const results = (data?.results ?? []).slice(0, limit);
  if (!results.length)
    return (
      <Empty emoji="🔭" title="Nobody yet for this need">
        Ask the community instead — answers stay for the next students.
      </Empty>
    );
  return (
    <div className={`grid gap-5 ${cols === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
      {results.map((r) => (
        <RecommendationCard key={r.profile.id} rec={r} need={need} compact={compact} />
      ))}
    </div>
  );
}
