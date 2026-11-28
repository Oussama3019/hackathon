import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import ConnectButton from "../components/ConnectButton";
import Journey from "../components/Journey";
import { Avatar, ErrorBox, Loading } from "../components/ui";
import { useAuth } from "../lib/auth";
import { t } from "../lib/i18n";
import { STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { ConnectionState, Profile, Reputation } from "../types";
import { LevelBar } from "./quests/Rewards";

const INTENT = {
  SEEKING: { title: "Looking for help with", emoji: "🔎", cls: "bg-tomato-soft" },
  INTERESTED_IN: { title: "Interests", emoji: "✨", cls: "bg-lilac-soft" },
} as const;

export default function ProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: p, error, loading, reload } = useApi<Profile>(`/profiles/${id}`);
  const progress = useApi<Reputation>(`/profiles/${id}/progress`);
  const [conn, setConn] = useState<ConnectionState | null | undefined>(undefined);

  if (loading && !p) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!p) return null;
  const isMe = user?.id === p.id;
  const connection = conn === undefined ? p.connection : conn;

  return (
    <div className="space-y-10">
      <section className="card tape relative overflow-hidden p-6 sm:p-8" style={{ ["--tape" as any]: "var(--color-sky)" }}>
        <div className="flex flex-wrap items-start gap-6">
          <Avatar profile={p} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-4xl font-extrabold">{p.full_name}</h1>
            <p className="mt-1 text-lg">{p.headline}</p>
            <p className="mt-1 text-sm text-ink-soft">
              📍 {p.city_current}
              {p.city_destination && p.arrival_stage === "before_arrival" && ` → ${p.city_destination}`} · {t("from {country}", { country: p.origin_country })}
              {p.languages.length > 0 && ` · 🗣️ ${p.languages.join(", ")}`}
            </p>
            {p.role === "student" && (
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="chip bg-sky-soft">{STATUS_LABEL.arrival_stage[p.arrival_stage]}</span>
                {p.housing_status !== "not_needed" && <span className="chip bg-sun-soft">{STATUS_LABEL.housing_status[p.housing_status]}</span>}
                {p.internship_status !== "not_looking" && <span className="chip bg-mint-soft">{STATUS_LABEL.internship_status[p.internship_status]}</span>}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {isMe ? (
              <Link to="/profile/edit" className="btn btn-sun">✏️ {t("Edit my journey")}</Link>
            ) : (
              user && <ConnectButton profile={p} connection={connection} onChange={setConn} />
            )}
          </div>
        </div>
        {p.bio && <p className="hand mt-6 max-w-3xl text-2xl leading-snug text-ink-soft">“{p.bio}”</p>}
      </section>

      {progress.data && p.role === "student" && (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="card-flat p-5">
            <LevelBar level={progress.data.level} />
            <p className="mt-4 text-sm"><strong>{t("{n} quest XP", { n: progress.data.quest_xp })}</strong> {t("earned from completed quests and used in people matching.")}</p>
          </div>
          <div className="card-flat p-5">
            <h2 className="font-extrabold">🏅 {t("Track record")}</h2>
            {progress.data.track_record === "new" ? (
              <p className="mt-1 text-sm text-ink-soft">{t("Just getting started: not enough confirmed activity yet to judge.")}</p>
            ) : (
              <p className="mono mt-1 text-sm">
                {t("{q} quests · {h} students helped · {c} cards", { q: progress.data.stats.quests_completed, h: progress.data.stats.students_helped, c: progress.data.stats.knowledge_cards })}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {progress.data.badges.map((b) => (
                <span key={b.key} className="chip bg-sun-soft px-3 py-1 text-sm">{b.emoji} {t(b.label)}</span>
              ))}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">🎓 {t("Academic journey")}</h2>
        <Journey education={p.education} />
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {(Object.keys(INTENT) as (keyof typeof INTENT)[]).map((intent) => {
          const tags = p.tags.filter((tag) => tag.intent === intent);
          return (
            <div key={intent} className={`card-flat p-4 ${INTENT[intent].cls}`}>
              <h3 className="font-extrabold">
                {INTENT[intent].emoji} {t(INTENT[intent].title)}
              </h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tags.length ? tags.map((tag) => <span key={tag.slug} className="chip">{t(tag.label)}</span>) : <span className="text-sm text-ink-soft">—</span>}
              </div>
            </div>
          );
        })}
      </section>

      {p.experiences.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-extrabold">💼 {t("Experience")}</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {p.experiences.map((x) => (
              <div key={x.id} className="card-flat p-4">
                <div className="flex items-center justify-between gap-2">
                  <b>{x.title}</b>
                  <span className="chip bg-paper-2">{t(x.kind)} · {x.year}</span>
                </div>
                <div className="text-sm text-ink-soft">{x.company.name} · {x.company.city}</div>
                {x.description && <p className="mt-2 text-sm">{x.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
