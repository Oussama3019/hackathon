import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, qs } from "../api/client";
import { Avatar, Chip, Empty, ErrorBox, Loading, Modal, PageHeader } from "../components/ui";
import { useAuth } from "../lib/auth";
import { plural, t } from "../lib/i18n";
import { COLOR_BG, QUESTION_CATEGORIES, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Question, QuestionBrief, School } from "../types";

function AskForm({ onDone, defaultSchool, defaultTitle, defaultCategory }: {
  onDone: (q: Question) => void; defaultSchool?: string; defaultTitle?: string; defaultCategory?: string;
}) {
  const { user } = useAuth();
  const schools = useApi<School[]>("/schools");
  const [f, setF] = useState({
    title: defaultTitle ?? "",
    body: "",
    category: defaultCategory && defaultCategory in QUESTION_CATEGORIES ? defaultCategory : "housing",
    tags: "",
    city: user?.arrival_stage === "before_arrival" ? user.city_destination : user?.city_current ?? "",
    school_id: defaultSchool ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const q = await api<Question>("/questions", {
        body: {
          title: f.title,
          body: f.body,
          category: f.category,
          tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
          city: f.city || null,
          school_id: f.school_id ? Number(f.school_id) : null,
        },
      });
      onDone(q);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(QUESTION_CATEGORIES).map(([k, c]) => (
          <button type="button" key={k} onClick={() => setF({ ...f, category: k })} className={`btn btn-sm ${f.category === k ? COLOR_BG[c.color] : ""}`}>
            {c.emoji} {c.label}
          </button>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="q-title">{t("Your question")}</label>
        <input id="q-title" className="input" placeholder={t("e.g. Which neighbourhood is best near ENSAI?")} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} minLength={10} required />
      </div>
      <div>
        <label className="label" htmlFor="q-body">{t("Details")}</label>
        <textarea id="q-body" className="input min-h-28" placeholder={t("Give some context so people can really help (at least 20 characters).")} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} minLength={20} required />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input className="input" placeholder={t("City")} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} aria-label={t("City")} />
        <select className="input" value={f.school_id} onChange={(e) => setF({ ...f, school_id: e.target.value })} aria-label={t("School")}>
          <option value="">{t("No specific school")}</option>
          {schools.data?.map((s) => <option key={s.id} value={s.id}>{s.short_name}</option>)}
        </select>
        <input className="input" placeholder={t("Tags, comma separated")} value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} aria-label={t("Tags")} />
      </div>
      {error && <p className="text-sm font-bold text-tomato">{error}</p>}
      <div className="flex justify-end">
        <button className="btn btn-ink" disabled={busy}>{busy ? t("Posting…") : t("Post my question 🚀")}</button>
      </div>
    </form>
  );
}

export default function Community() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ category: "", status: "", q: "" });
  const path = useMemo(() => `/questions${qs(filters)}`, [filters]);
  const { data, error, loading, reload } = useApi<QuestionBrief[]>(path);
  const asking = params.get("ask") === "1";

  return (
    <div>
      <PageHeader
        kicker={t("ask once, help many")}
        title={t("Community")}
        emoji="💬"
        action={<button className="btn btn-sun" onClick={() => setParams({ ask: "1" })}>✍️ {t("Ask a question")}</button>}
      >
        {t("Questions and answers that don't disappear in a feed. The author marks the answer that solved it.")}
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className={`btn btn-sm ${!filters.category ? "btn-ink" : ""}`} onClick={() => setFilters({ ...filters, category: "" })}>{t("All")}</button>
        {Object.entries(QUESTION_CATEGORIES).map(([k, c]) => (
          <button key={k} className={`btn btn-sm ${filters.category === k ? COLOR_BG[c.color] : ""}`} onClick={() => setFilters({ ...filters, category: k })}>
            {c.emoji} {c.label}
          </button>
        ))}
        <select className="input ml-auto w-auto" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} aria-label={t("Status")}>
          <option value="">{t("Solved & unsolved")}</option>
          <option value="SOLVED">✅ {t("Solved")}</option>
          <option value="UNSOLVED">❓ {t("Unsolved")}</option>
        </select>
        <input className="input w-full sm:w-64" placeholder={`🔍 ${t("Search…")}`} value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} aria-label={t("Search questions")} />
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty emoji="🦗" title={t("No question here yet")}>{t("Be the first to ask!")}</Empty>}

      <div className="space-y-4">
        {data?.map((q) => {
          const cat = QUESTION_CATEGORIES[q.category];
          return (
            <Link key={q.id} to={`/community/${q.id}`} className="card card-hover flex gap-4 p-5">
              <div className="hidden w-20 shrink-0 flex-col items-center gap-2 text-center sm:flex">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink text-2xl ${COLOR_BG[cat?.color ?? "sun"]}`}>{cat?.emoji}</span>
                <span className="text-xs font-bold">{plural(q.answer_count, "{n} answer", "{n} answers")}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {q.status === "SOLVED" ? <Chip color="mint">✅ {t("Solved")}</Chip> : <Chip>❓ {t("Unsolved")}</Chip>}
                  {q.school && <Chip color="lilac">{q.school.emoji} {q.school.short_name}</Chip>}
                  {q.city && <Chip>📍 {q.city}</Chip>}
                </div>
                <h2 className="mt-2 text-xl font-extrabold leading-snug">{q.title}</h2>
                <p className="mt-1 text-sm text-ink-soft">{q.excerpt}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                  <Avatar profile={q.author} size="sm" />
                  <span><b className="text-ink">{q.author.full_name}</b> · {timeAgo(q.created_at)}</span>
                  {q.tags.map((tag) => <span key={tag} className="rounded-full bg-paper-2 px-2 py-0.5">#{tag}</span>)}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <Modal open={asking} onClose={() => setParams({})} title={t("Ask the community")}>
        <AskForm
          defaultSchool={params.get("school") ?? undefined}
          defaultTitle={params.get("title") ?? undefined}
          defaultCategory={params.get("category") ?? undefined}
          onDone={(q) => navigate(`/community/${q.id}`)}
        />
      </Modal>
    </div>
  );
}
