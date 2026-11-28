import { useState } from "react";
import { Link } from "react-router-dom";
import { t } from "../lib/i18n";
import { COLOR_BG, NEED_META } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Recommendation } from "../types";
import ConnectButton from "./ConnectButton";
import { Avatar, Empty, ErrorBox, Loading, ScoreSticker } from "./ui";

export function NeedPicker({ value, onChange }: { value: string; onChange: (n: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("What do you need help with?")}>
      {Object.entries(NEED_META).map(([key, n]) => {
        const active = key === value;
        return (
          <button
            key={key}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`btn btn-sm ${active ? COLOR_BG[n.color] : "bg-white"}`}
          >
            <span>{n.emoji}</span>
            {n.label}
          </button>
        );
      })}
    </div>
  );
}

export function RecommendationCard({ rec, need }: { rec: Recommendation; need: string }) {
  const [connection, setConnection] = useState(rec.connection);
  const p = rec.profile;
  return (
    <article className="card flex h-full flex-col gap-3 p-5">
      <div className="flex items-center gap-3">
        <Avatar profile={p} />
        <div className="min-w-0 flex-1">
          <Link to={`/profile/${p.id}`} className="block truncate font-display text-lg font-extrabold hover:underline">
            {p.full_name}
          </Link>
          <div className="truncate text-sm text-ink-soft">
            {p.current_school ? `${p.current_school.short_name} · ` : ""}
            {p.city_current}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <ScoreSticker percent={rec.percent} />
          <span className="mono whitespace-nowrap text-xs">{t("{n} quest XP", { n: rec.quest_xp })}</span>
        </div>
      </div>
      <ul className="space-y-1 text-sm">
        {rec.reasons.slice(0, 3).map((r) => (
          <li key={r} className="flex gap-2">
            <span className="font-bold text-[#15803d]">✓</span>
            <span>{r}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <ConnectButton profile={p} connection={connection} need={need} onChange={setConnection} size="sm" />
        <Link to={`/profile/${p.id}`} className="btn btn-sm">
          {t("Profile")}
        </Link>
      </div>
    </article>
  );
}

export function RecommendationList({ need, limit, cols = 3 }: { need: string; limit?: number; cols?: 2 | 3 }) {
  const { data, error, loading, reload } = useApi<{ need: string; results: Recommendation[] }>(
    `/recommendations?need=${need}`
  );
  if (loading && !data) return <Loading label={t("Finding your people…")} />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const results = (data?.results ?? []).slice(0, limit);
  if (!results.length)
    return (
      <Empty emoji="🔭" title={t("Nobody yet for this need")}>
        <Link to="/quests/new" className="btn btn-sun">{t("Post a quest")}</Link>
      </Empty>
    );
  return (
    <div className={`grid gap-5 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>
      {results.map((r) => (
        <RecommendationCard key={`${need}-${r.profile.id}`} rec={r} need={need} />
      ))}
    </div>
  );
}
