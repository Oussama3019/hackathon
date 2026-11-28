import { useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { api, qs } from "../../api/client";
import { Avatar, Empty, ErrorBox, Loading, Modal, PageHeader, useToast } from "../../components/ui";
import { t } from "../../lib/i18n";
import { CATEGORY_META, CATEGORY_ORDER, shortDate } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { KnowledgeBrief, KnowledgeCard } from "../../types";

export default function Knowledge() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const path = useMemo(() => `/knowledge${qs({ category, q })}`, [category, q]);
  const { data, error, loading, reload } = useApi<KnowledgeBrief[]>(path);
  return (
    <div>
      <PageHeader kicker={t("quest-to-knowledge")} title={t("What students learned")} emoji="📘">
        {t("Every completed quest can leave a card behind, so the next student doesn't start from zero.")}
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-2">
        <button className={`btn btn-sm ${!category ? "btn-ink" : ""}`} onClick={() => setCategory("")}>{t("All")}</button>
        {CATEGORY_ORDER.map((c) => (
          <button key={c} className={`btn btn-sm ${category === c ? "btn-ink" : ""}`} onClick={() => setCategory(c)}>
            {CATEGORY_META[c].emoji} {CATEGORY_META[c].short}
          </button>
        ))}
        <input className="input ml-auto w-full py-1.5 text-sm sm:w-64" placeholder={`🔍 ${t("Search…")}`} onKeyDown={(e) => e.key === "Enter" && setQ((e.target as HTMLInputElement).value)} aria-label={t("Search cards")} />
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty emoji="📘" title={t("No card yet")}>{t("Complete a quest and share what you learned.")}</Empty>}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {data?.map((c) => (
          <Link key={c.id} to={`/knowledge/${c.id}`} className="card card-hover block p-5">
            <div className="kicker text-ink-soft">{CATEGORY_META[c.category]?.emoji} {CATEGORY_META[c.category]?.label} · {c.city}</div>
            <h2 className="mt-2 text-xl font-extrabold leading-snug">{c.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{c.summary}</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-ink-soft">
              <div className="flex -space-x-2">{c.contributors.map((p) => <Avatar key={p.id} profile={p} size="sm" />)}</div>
              {c.contributors.map((p) => p.full_name.split(" ")[0]).join(" & ")} · {c.published_at && shortDate(c.published_at)}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Section({ emoji, title, note, children, tone }: { emoji: string; title: string; note: string; children: ReactNode; tone: string }) {
  return (
    <section className={`card-flat p-5 ${tone}`}>
      <h2 className="text-xl font-extrabold">{emoji} {t(title)}</h2>
      <p className="kicker mt-0.5 text-ink-soft">{t(note)}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function KnowledgePage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: c, error, loading, reload } = useApi<KnowledgeCard>(`/knowledge/${id}`);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  if (loading && !c) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!c) return null;
  const list = (xs: string[]) => <ul className="space-y-1.5">{xs.map((x) => <li key={x} className="flex gap-2"><span className="text-tomato">✦</span>{x}</li>)}</ul>;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/knowledge" className="btn btn-sm">← {t("Knowledge")}</Link>
      <header className="card tape p-6 sm:p-8" style={{ ["--tape" as any]: "var(--color-lilac)" }}>
        <div className="kicker text-ink-soft">{CATEGORY_META[c.category]?.emoji} {t("knowledge card")} · {c.city}</div>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{c.title}</h1>
        <p className="mt-3 text-lg">{c.summary}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          <div className="flex -space-x-2">{c.contributors.map((p) => <Avatar key={p.id} profile={p} size="sm" />)}</div>
          <span>{t("by {names}", { names: c.contributors.map((p) => p.full_name).join(", ") })}</span>
          {c.published_at && <span className="mono">· {t("published {date}", { date: shortDate(c.published_at) })}</span>}
        </div>
        {c.source_quest && (
          <Link to={`/quests/${c.source_quest.id}`} className="mt-3 inline-block text-sm font-bold underline">
            📌 {t("Born from the quest “{title}”", { title: c.source_quest.title })}
          </Link>
        )}
      </header>

      <Section emoji="🧑‍🎓" title="Personal experience" note="what happened to them — your case may differ" tone="bg-sun-soft">
        {c.experience.duration && <p className="mb-2"><b>{t("Time it took:")}</b> {c.experience.duration}</p>}
        {c.experience.difficulties.length > 0 && <><b>{t("Difficulties")}</b>{list(c.experience.difficulties)}</>}
        {!c.experience.duration && c.experience.difficulties.length === 0 && <p className="text-ink-soft">—</p>}
      </Section>

      <Section emoji="💬" title="Community recommendations" note="advice from students who did it" tone="bg-pink-soft">
        {c.recommendations.advice.length > 0 && list(c.recommendations.advice)}
        {c.recommendations.documents.length > 0 && <div className="mt-3"><b>{t("Documents they needed")}</b>{list(c.recommendations.documents)}</div>}
        {c.recommendations.tips.map((t) => (
          <blockquote key={t.text} className="mt-3 rounded-xl bg-white p-3 text-sm"><span className="hand text-lg">“{t.text}”</span> <span className="text-ink-soft">— {t.name}</span></blockquote>
        ))}
      </Section>

      <Section emoji="🏛️" title="Official resources" note="authoritative sources · always check them before acting" tone="bg-sky-soft">
        {c.official.length ? (
          <div className="flex flex-wrap gap-2">
            {c.official.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener" className="btn btn-sm whitespace-normal text-left">{l.label} ↗</a>)}
          </div>
        ) : <p className="text-ink-soft">{t("No official link yet.")}</p>}
        <p className="mt-3 text-xs text-ink-soft">
          {c.last_reviewed_at ? t("Last reviewed {date}.", { date: shortDate(c.last_reviewed_at) }) : t("Not reviewed by a moderator yet.")} {t("Rules change: the official websites are the reference.")}
        </p>
      </Section>

      <div className="text-center">
        <button className="text-sm font-bold text-ink-soft underline" onClick={() => setReporting(true)}>{t("Something wrong or outdated? Report it")}</button>
      </div>
      <Modal open={reporting} onClose={() => setReporting(false)} title={t("Report this card")}>
        <textarea className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("What should be corrected?")} aria-label={t("Reason")} />
        <button className="btn btn-ink mt-3 w-full" disabled={reason.trim().length < 5} onClick={async () => {
          await api("/reports", { body: { target_type: "knowledge", target_id: c.id, reason } });
          toast(t("Thanks! A moderator will check it."), "🛡️");
          setReporting(false);
        }}>{t("Send")}</button>
      </Modal>
    </div>
  );
}
