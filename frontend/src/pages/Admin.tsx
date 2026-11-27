import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Avatar, Chip, Empty, ErrorBox, Loading, PageHeader, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { SCHOOL_TYPES, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Submission } from "../types";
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
      toast(action === "approve" ? `“${s.payload.name}” added to the database` : "Submission rejected", action === "approve" ? "✅" : "🗑️");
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
          <Chip color="lilac">{s.kind}</Chip>
          <h2 className="mt-2 text-2xl font-extrabold">{s.payload.name}</h2>
          <div className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
            <Avatar profile={s.submitter} size="sm" /> proposed by <b className="text-ink">{s.submitter.full_name}</b> · {timeAgo(s.created_at)}
          </div>
        </div>
        <Chip color={STATUS_CHIP[s.status].color}>{STATUS_CHIP[s.status].label}</Chip>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {s.school && (<><dt className="font-bold">School</dt><dd>{s.school.name}</dd></>)}
        {Object.entries(s.payload)
          .filter(([k, v]) => FIELD_LABELS[k] && v !== "" && v !== null && !(Array.isArray(v) && !v.length))
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-bold">{FIELD_LABELS[k]}</dt>
              <dd className="break-words">
                {k === "website" ? <a href={String(v)} target="_blank" rel="noreferrer noopener" className="underline">{String(v)}</a>
                  : k === "school_type" ? SCHOOL_TYPES[String(v)] ?? String(v)
                  : Array.isArray(v) ? v.join(", ") : String(v)}
              </dd>
            </div>
          ))}
      </dl>

      <div className="mt-4">
        <div className="hand text-xl text-tomato">sources</div>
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
              <b>⚠️ Possible duplicates</b>
              <ul className="mt-1 space-y-1">
                {s.duplicates.map((d) => (
                  <li key={`${d.kind}-${d.id}`}>
                    {d.kind === "school" ? <Link to={`/schools/${d.id}`} className="font-bold underline">{d.name}</Link> : <b>{d.name}</b>}{" "}
                    <span className="text-ink-soft">({d.kind}{d.city ? `, ${d.city}` : ""}) — {d.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <b>✅ No duplicate found</b>
          )}
        </div>
      )}

      {s.status === "PENDING" && (
        <div className="mt-4 flex flex-wrap gap-2">
          <input className="input flex-1" placeholder="Note for the contributor (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Review note" />
          <button className="btn btn-mint" onClick={() => review("approve")} disabled={busy}>✔ Approve</button>
          <button className="btn btn-tomato" onClick={() => review("reject")} disabled={busy}>✖ Reject</button>
        </div>
      )}
      {s.review_note && s.status !== "PENDING" && <p className="mt-3 text-sm text-ink-soft">Note: “{s.review_note}”</p>}
    </article>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const [status, setStatus] = useState<Submission["status"]>("PENDING");
  const { data, error, loading, reload } = useApi<Submission[]>(user?.role === "admin" ? `/admin/submissions?status=${status}` : null);

  if (user?.role !== "admin") return <ErrorBox message="This page is for moderators only." />;

  return (
    <div>
      <PageHeader kicker="moderation" title="Review queue" emoji="🛡️">
        Check the sources, watch for duplicates, then approve or reject. Approved entries join the shared database instantly.
      </PageHeader>
      <div className="mb-6 flex gap-2">
        {(["PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
          <button key={st} className={`btn btn-sm ${status === st ? "btn-ink" : ""}`} onClick={() => setStatus(st)}>
            {STATUS_CHIP[st].label}
          </button>
        ))}
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data?.length === 0 && <Empty emoji="🧹" title="Nothing here">The queue is clean!</Empty>}
      <div className="space-y-5">
        {data?.map((s) => <SubmissionCard key={s.id} s={s} onDone={reload} />)}
      </div>
    </div>
  );
}
