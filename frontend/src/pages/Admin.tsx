import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Avatar, Chip, Empty, ErrorBox, Loading, PageHeader, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { t } from "../lib/i18n";
import { SCHOOL_TYPES, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { ProfileCard, QuestCard, Submission } from "../types";
import { STATUS_CHIP } from "./Contribute";

const FIELD_LABELS: Record<string, string> = {
  city: "City", country: "Country", website: "Website", school_type: "Type", fields: "Fields",
  sector: "Sector", level: "Level", description: "Description", lat: "Latitude", lng: "Longitude",
};

function SubmissionCard({ s, onDone }: { s: Submission; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const review = async (action: "approve" | "reject") => {
    setBusy(true);
    try {
      await api(`/admin/submissions/${s.id}/${action}`, { body: { note } });
      toast(action === "approve" ? t("“{name}” added to the database", { name: s.payload.name }) : t("Submission rejected"), action === "approve" ? "✅" : "🗑️");
      onDone();
    } catch (e: any) {
      toast(e.message, "⚠️");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Chip color="lilac">{t(s.kind)}</Chip>
          <h2 className="mt-2 text-2xl font-extrabold">{s.payload.name}</h2>
          <div className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
            <Avatar profile={s.submitter} size="sm" /> {t("proposed by")} <b className="text-ink">{s.submitter.full_name}</b> · {timeAgo(s.created_at)}
          </div>
        </div>
        <Chip color={STATUS_CHIP[s.status].color}>{t(STATUS_CHIP[s.status].label)}</Chip>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {s.school && (<><dt className="font-bold">{t("School")}</dt><dd>{s.school.name}</dd></>)}
        {Object.entries(s.payload)
          .filter(([k, v]) => FIELD_LABELS[k] && v !== "" && v !== null && !(Array.isArray(v) && !v.length))
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-bold">{t(FIELD_LABELS[k])}</dt>
              <dd className="break-words">
                {k === "website" ? <a href={String(v)} target="_blank" rel="noreferrer noopener" className="underline">{String(v)}</a>
                  : k === "school_type" ? SCHOOL_TYPES[String(v)] ?? String(v)
                  : Array.isArray(v) ? v.join(", ") : String(v)}
              </dd>
            </div>
          ))}
      </dl>

      <div className="mt-4">
        <div className="hand text-xl text-tomato">{t("sources")}</div>
        <ul className="text-sm">
          {s.sources.map((src) => (
            <li key={src.url}>🔗 <a href={src.url} target="_blank" rel="noreferrer noopener" className="font-bold underline">{src.label || src.url}</a> <span className="text-ink-soft">({src.url})</span></li>
          ))}
        </ul>
      </div>

      {s.duplicates && (
        <div className={`mt-4 rounded-2xl border-2 p-3 text-sm ${s.duplicates.length ? "border-tomato bg-tomato-soft" : "border-mint bg-mint-soft"}`}>
          {s.duplicates.length ? (
            <>
              <b>⚠️ {t("Possible duplicates")}</b>
              <ul className="mt-1 space-y-1">
                {s.duplicates.map((d) => (
                  <li key={`${d.kind}-${d.id}`}>
                    {d.kind === "school" ? <Link to={`/schools/${d.id}`} className="font-bold underline">{d.name}</Link> : <b>{d.name}</b>}{" "}
                    <span className="text-ink-soft">({t(d.kind)}{d.city ? `, ${d.city}` : ""}) — {d.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <b>✅ {t("No duplicate found.")}</b>
          )}
        </div>
      )}

      {s.status === "PENDING" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <input className="input flex-1" placeholder={t("Note for the contributor (optional)")} value={note} onChange={(e) => setNote(e.target.value)} aria-label={t("Review note")} />
          <button className="btn btn-mint" onClick={() => review("approve")} disabled={busy}>✔ {t("Approve")}</button>
          <button className="btn btn-tomato" onClick={() => review("reject")} disabled={busy}>✖ {t("Reject")}</button>
        </div>
      )}
      {s.review_note && s.status !== "PENDING" && <p className="mt-3 text-sm text-ink-soft">{t("Note:")} “{s.review_note}”</p>}
    </article>
  );
}

interface Attention {
  disputed: (QuestCard & { completions: { profile: ProfileCard; status: string }[] })[];
  reports: { id: number; target_type: string; target_id: number; reason: string; created_at: string; reporter: ProfileCard }[];
}

/** Disputed quests (no rewards until resolved) and reports from the community. */
function QuestAttention() {
  const { data, reload } = useApi<Attention>("/admin/quests/attention");
  const toast = useToast();
  if (!data || (data.disputed.length === 0 && data.reports.length === 0)) return null;
  const resolve = async (id: number, action: "complete" | "cancel") => {
    await api(`/admin/quests/${id}/resolve`, { body: { action } });
    toast(action === "complete" ? t("Quest validated, rewards paid") : t("Quest cancelled"), "🛡️");
    reload();
  };
  const link = (r: Attention["reports"][number]) =>
    r.target_type === "quest" ? `/quests/${r.target_id}` : r.target_type === "knowledge" ? `/knowledge/${r.target_id}` : `/profile/${r.target_id}`;
  return (
    <section className="card mb-10 space-y-4 bg-tomato-soft p-5">
      <h2 className="text-xl font-extrabold">⚠️ {t("Quests that need you")}</h2>
      {data.disputed.map((q) => (
        <div key={q.id} className="card-flat flex flex-wrap items-center gap-3 p-3">
          <div className="min-w-0 flex-1">
            <Link to={`/quests/${q.id}`} className="font-bold hover:underline">{q.title}</Link>
            <div className="text-xs text-ink-soft">
              {t("disputed")} · {q.completions.map((c) => `${c.profile.full_name.split(" ")[0]}: ${c.status.toLowerCase()}`).join(" · ")}
            </div>
          </div>
          <button className="btn btn-sm btn-mint" onClick={() => resolve(q.id, "complete")}>{t("Validate & pay")}</button>
          <button className="btn btn-sm" onClick={() => resolve(q.id, "cancel")}>{t("Cancel the quest")}</button>
        </div>
      ))}
      {data.reports.map((r) => (
        <div key={r.id} className="card-flat flex flex-wrap items-center gap-3 p-3">
          <div className="min-w-0 flex-1">
            <Link to={link(r)} className="font-bold hover:underline">{t("Report on a {type}", { type: t(r.target_type) })}</Link>
            <div className="text-xs text-ink-soft">“{r.reason}” — {r.reporter.full_name} · {timeAgo(r.created_at)}</div>
          </div>
          <button className="btn btn-sm" onClick={async () => { await api(`/admin/reports/${r.id}/close`, { method: "POST" }); reload(); }}>
            {t("Close")}
          </button>
        </div>
      ))}
    </section>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const [status, setStatus] = useState<Submission["status"]>("PENDING");
  const { data, error, loading, reload } = useApi<Submission[]>(user?.role === "admin" ? `/admin/submissions?status=${status}` : null);

  if (user?.role !== "admin") return <ErrorBox message={t("This page is for moderators only.")} />;

  return (
    <div>
      <PageHeader kicker={t("moderation")} title={t("Review queue")} emoji="🛡️">
        {t("Check the sources, watch for duplicates, then approve or reject. Approved entries join the shared database instantly.")}
      </PageHeader>
      <QuestAttention />
      <div className="mb-6 flex gap-2">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
          <button key={st} className={`btn btn-sm ${status === st ? "btn-ink" : ""}`} onClick={() => setStatus(st)}>
            {t(STATUS_CHIP[st].label)}
          </button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty emoji="🧹" title={t("Nothing here")}>{t("The queue is clean!")}</Empty>}
      <div className="space-y-5">
        {data?.map((s) => <SubmissionCard key={s.id} s={s} onDone={reload} />)}
      </div>
    </div>
  );
}
