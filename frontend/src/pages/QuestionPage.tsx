import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Avatar, Chip, ErrorBox, Loading, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { plural, t } from "../lib/i18n";
import { QUESTION_CATEGORIES, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Question } from "../types";

export default function QuestionPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { data: q, setData, error, loading, reload } = useApi<Question>(`/questions/${id}`);
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading && !q) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!q) return null;
  const cat = QUESTION_CATEGORIES[q.category];

  const act = async (path: string, msg?: string) => {
    try {
      setData(await api<Question>(path, { method: "POST" }));
      if (msg) toast(msg, "✅");
    } catch (e: any) {
      toast(e.message, "⚠️");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      setData(await api<Question>(`/questions/${q.id}/answers`, { body: { body, source_url: source || null } }));
      setBody("");
      setSource("");
      toast(t("Answer posted — thanks for helping!"), "💛");
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link to="/community" className="btn btn-sm">← {t("Community")}</Link>

      <article className="card p-6 sm:p-8">
        <div className="flex flex-wrap gap-2">
          <Chip color={cat?.color}>{cat?.emoji} {cat?.label}</Chip>
          {q.status === "SOLVED" ? <Chip color="mint">✅ {t("Solved")}</Chip> : <Chip>❓ {t("Unsolved")}</Chip>}
          {q.school && <Link to={`/schools/${q.school.id}`} className="chip bg-lilac-soft">{q.school.emoji} {q.school.short_name}</Link>}
          {q.city && <Chip>📍 {q.city}</Chip>}
        </div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight">{q.title}</h1>
        <p className="mt-4 whitespace-pre-line text-lg">{q.body}</p>
        <div className="mt-5 flex items-center gap-2 text-sm text-ink-soft">
          <Avatar profile={q.author} size="sm" />
          <Link to={`/profile/${q.author.id}`} className="font-bold text-ink hover:underline">{q.author.full_name}</Link> · {t("asked {when}", { when: timeAgo(q.created_at) })}
        </div>
      </article>

      {q.category === "administration" && (
        <p className="card-flat bg-sky-soft p-3 text-sm">
          📌 {t("Administrative rules change. An accepted answer means it helped the author — always double-check on the official websites")}
          (<Link to="/resources" className="font-bold underline">{t("Guides")}</Link>).
        </p>
      )}

      <section>
        <h2 className="mb-4 text-2xl font-extrabold">{plural(q.answers.length, "{n} answer", "{n} answers")}</h2>
        {q.is_mine && q.status === "UNSOLVED" && q.answers.length > 0 && (
          <p className="hand mb-3 text-2xl text-tomato">{t("it's your question: mark the answer that solved it ↓")}</p>
        )}
        <div className="space-y-4">
          {q.answers.map((a) => (
            <div key={a.id} className={`card-flat flex gap-4 p-5 ${a.accepted ? "border-mint bg-mint-soft shadow-pop" : ""}`}>
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={() => act(`/answers/${a.id}/vote`)}
                  disabled={!user || a.author.id === user?.id}
                  className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-ink text-lg shadow-pop-sm transition active:translate-y-0.5 disabled:opacity-40 ${a.voted_by_me ? "bg-sun" : "bg-white"}`}
                  aria-label={a.voted_by_me ? t("Remove upvote") : t("Upvote")}
                  title={a.author.id === user?.id ? t("You can't vote for your own answer") : t("Useful answer")}
                >
                  ▲
                </button>
                <span className="font-display text-lg font-extrabold">{a.votes}</span>
              </div>
              <div className="min-w-0 flex-1">
                {a.accepted && <div className="hand mb-1 text-2xl text-ink">✅ {t("accepted by the author")}</div>}
                <p className="whitespace-pre-line">{a.body}</p>
                {a.source_url && (
                  <a href={a.source_url} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-sm font-bold underline">
                    🔗 {t("Source:")} {new URL(a.source_url).hostname}
                  </a>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  <Avatar profile={a.author} size="sm" />
                  <Link to={`/profile/${a.author.id}`} className="font-bold text-ink hover:underline">{a.author.full_name}</Link>· {timeAgo(a.created_at)}
                  {q.is_mine && (
                    <button className={`btn btn-sm ml-auto ${a.accepted ? "" : "btn-mint"}`} onClick={() => act(`/questions/${q.id}/accept/${a.id}`, a.accepted ? t("Unmarked") : t("Marked as solved!"))}>
                      {a.accepted ? t("Undo accept") : `✔ ${t("Accept this answer")}`}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {user && (
        <form onSubmit={submit} className="card space-y-3 p-6">
          <h2 className="text-xl font-extrabold">✍️ {t("Your answer")}</h2>
          <textarea className="input min-h-32" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("Share what worked for you…")} minLength={10} required aria-label={t("Your answer")} />
          <input className="input" type="url" value={source} onChange={(e) => setSource(e.target.value)} placeholder={t("Official source (optional), https://…")} aria-label={t("Source URL")} />
          {formError && <p className="text-sm font-bold text-tomato">{formError}</p>}
          <div className="flex justify-end">
            <button className="btn btn-ink" disabled={busy}>{busy ? t("Posting…") : t("Post answer")}</button>
          </div>
        </form>
      )}
    </div>
  );
}
