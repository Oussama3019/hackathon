import { Link, useParams } from "react-router-dom";
import SchoolMap from "../components/SchoolMap";
import { Avatar, Chip, Empty, ErrorBox, Loading } from "../components/ui";
import { plural, t } from "../lib/i18n";
import { QUESTION_CATEGORIES, SCHOOL_TYPES } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { ProfileCard, Programme, QuestionBrief, School } from "../types";

type Student = ProfileCard & { programme: string };
interface SchoolDetail extends School {
  programmes: Programme[];
  students: { CURRENT: Student[]; PAST: Student[]; TARGET: Student[] };
  questions: QuestionBrief[];
}

const GROUPS = [
  ["CURRENT", "Studying here now", "bg-sun-soft"],
  ["PAST", "Alumni", "bg-paper-2"],
  ["TARGET", "Aiming for it", "bg-lilac-soft"],
] as const;

export default function SchoolPage() {
  const { id } = useParams();
  const { data: s, error, loading, reload } = useApi<SchoolDetail>(`/schools/${id}`);
  if (loading && !s) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!s) return null;

  return (
    <div className="space-y-10">
      <Link to="/explore" className="btn btn-sm">← {t("Explore")}</Link>
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-20 w-20 shrink-0 -rotate-6 place-items-center rounded-3xl border-2 border-ink bg-sun text-5xl shadow-pop">{s.emoji}</span>
            <div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">{s.short_name}</h1>
              {s.name !== s.short_name && <div className="text-ink-soft">{s.name}</div>}
              <div className="mt-2 flex flex-wrap gap-2">
                <Chip>📍 {s.city}, {s.country}</Chip>
                <Chip color="sky">{SCHOOL_TYPES[s.school_type] ?? s.school_type}</Chip>
              </div>
            </div>
          </div>
          <p className="mt-5 text-lg">{s.description}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {s.fields.map((f) => <span key={f} className="chip bg-mint-soft">{f}</span>)}
          </div>
          {s.website && (
            <a href={s.website} target="_blank" rel="noreferrer noopener" className="btn btn-sm mt-5">
              🔗 {t("Official website")}
            </a>
          )}
        </div>
        <SchoolMap schools={[s]} focus={{ center: [s.lat, s.lng], zoom: 14 }} height={320} />
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">📘 {t("Programmes")}</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {s.programmes.map((p) => (
            <div key={p.id} className="card-flat flex items-center justify-between gap-3 p-4">
              <div>
                <div className="font-bold">{p.name}</div>
                <div className="text-sm text-ink-soft">{p.field}</div>
              </div>
              <Chip color="lilac">{p.level}</Chip>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">{t("Programme names are simplified for the demo — always check the official website.")}</p>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">🧑‍🎓 {t("Students linked to {school}", { school: s.short_name })}</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {GROUPS.map(([key, label, cls]) => (
            <div key={key} className={`card-flat p-4 ${cls}`}>
              <h3 className="mb-3 font-extrabold">{t(label)} <span className="text-ink-soft">({s.students[key].length})</span></h3>
              <ul className="space-y-2">
                {s.students[key].map((p) => (
                  <li key={p.id}>
                    <Link to={`/profile/${p.id}`} className="flex items-center gap-2 rounded-xl bg-white/70 p-2 hover:bg-white">
                      <Avatar profile={p} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{p.full_name}</span>
                        <span className="block truncate text-xs text-ink-soft">{p.programme}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {s.students[key].length === 0 && <li className="text-sm text-ink-soft">{t("Nobody yet.")}</li>}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-extrabold">💬 {t("Questions about {school}", { school: s.short_name })}</h2>
          <Link to={`/community?ask=1&school=${s.id}`} className="btn btn-sm btn-sun">{t("Ask about this school")}</Link>
        </div>
        {s.questions.length === 0 ? (
          <Empty emoji="🤔" title={t("No questions yet")}>{t("Be the first to ask!")}</Empty>
        ) : (
          <ul className="space-y-2">
            {s.questions.map((q) => (
              <li key={q.id}>
                <Link to={`/community/${q.id}`} className="card-flat flex items-center gap-3 p-3 hover:bg-sun-soft">
                  <span className="text-xl">{QUESTION_CATEGORIES[q.category]?.emoji}</span>
                  <span className="flex-1 font-bold">{q.title}</span>
                  <Chip color={q.status === "SOLVED" ? "mint" : undefined}>{q.status === "SOLVED" ? t("solved") : plural(q.answer_count, "{n} answer", "{n} answers")}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
