import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { qs } from "../api/client";
import { ErrorBox, Loading, PageHeader } from "../components/ui";
import { useAuth } from "../lib/auth";
import { dateLocale, t } from "../lib/i18n";
import { useApi } from "../lib/useApi";
import type { Resource, ResourceBrief } from "../types";

const KINDS = [
  { key: "city_guide", label: "City guides", emoji: "🏙️", cls: "bg-pink" },
  { key: "admin_guide", label: "Paperwork", emoji: "📄", cls: "bg-sky" },
  { key: "housing", label: "Housing", emoji: "🏠", cls: "bg-sun" },
] as const;

function Verified({ date }: { date: string | null }) {
  return date ? (
    <span className="chip bg-mint-soft">✅ {t("checked {date}", { date: new Date(date).toLocaleDateString(dateLocale()) })}</span>
  ) : (
    <span className="chip bg-paper-2" title={t("Demo content: check the official links")}>⚠️ {t("not verified yet")}</span>
  );
}

export default function Resources() {
  const { user } = useAuth();
  const [kind, setKind] = useState("");
  const [city, setCity] = useState(user?.arrival_stage === "before_arrival" ? user.city_destination : user?.city_current ?? "");
  const path = useMemo(() => `/resources${qs({ kind, country: "France", city })}`, [kind, city]);
  const { data, error, loading, reload } = useApi<ResourceBrief[]>(path);

  return (
    <div>
      <PageHeader kicker={t("no more 20 open tabs")} title={t("Guides")} emoji="📚">
        {t("City guides, paperwork step by step and housing tips — the same guides your roadmap links to.")}
      </PageHeader>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button className={`btn btn-sm ${!kind ? "btn-ink" : ""}`} onClick={() => setKind("")}>{t("Everything")}</button>
        {KINDS.map((k) => (
          <button key={k.key} className={`btn btn-sm ${kind === k.key ? k.cls : ""}`} onClick={() => setKind(k.key)}>
            {k.emoji} {t(k.label)}
          </button>
        ))}
        <select className="input ml-auto w-auto" value={city} onChange={(e) => setCity(e.target.value)} aria-label={t("City")}>
          <option value="">🇫🇷 {t("All of France")}</option>
          <option value="Rennes">🏰 Rennes</option>
          <option value="Paris">🗼 Paris</option>
        </select>
      </div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((r) => (
          <Link key={r.slug} to={`/resources/${r.slug}`} className="card card-hover flex flex-col p-5">
            <span className="text-4xl">{r.emoji}</span>
            <h2 className="mt-3 text-xl font-extrabold leading-snug">{r.title}</h2>
            <p className="mt-2 flex-1 text-sm text-ink-soft">{r.summary}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <span className="chip">{t(KINDS.find((k) => k.key === r.kind)?.label ?? "")}</span>
              {r.city && <span className="chip">📍 {r.city}</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ResourcePage() {
  const { slug } = useParams();
  const { data: r, error, loading, reload } = useApi<Resource>(`/resources/${slug}`);
  if (loading && !r) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!r) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Link to="/resources" className="btn btn-sm">← {t("Guides")}</Link>
      <header className="card tape p-6 sm:p-8" style={{ ["--tape" as any]: "var(--color-sky)" }}>
        <div className="text-5xl">{r.emoji}</div>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight">{r.title}</h1>
        <p className="mt-3 text-lg text-ink-soft">{r.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Verified date={r.last_verified} />
          <span className="chip">🇫🇷 {r.country}{r.city ? ` · ${r.city}` : ""}</span>
        </div>
      </header>

      {r.steps.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-extrabold">👣 {t("Step by step")}</h2>
          <ol className="space-y-3">
            {r.steps.map((s, i) => (
              <li key={i} className="card-flat flex items-start gap-3 p-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun font-display font-extrabold">{i + 1}</span>
                <span className="pt-1">{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {r.documents.length > 0 && (
        <section className="card-flat bg-lilac-soft p-5">
          <h2 className="mb-3 text-xl font-extrabold">🗂️ {t("Documents usually requested")}</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {r.documents.map((d) => <li key={d} className="flex gap-2"><span>☐</span>{d}</li>)}
          </ul>
          <p className="mt-3 text-xs text-ink-soft">{t("The exact list depends on your situation: always check the official website.")}</p>
        </section>
      )}

      {r.sections.map((s) => (
        <section key={s.title}>
          <h2 className="mb-3 text-2xl font-extrabold">{s.emoji} {s.title}</h2>
          {s.body && <p className="mb-2 text-ink-soft">{s.body}</p>}
          <ul className="space-y-2">
            {s.items.map((it) => (
              <li key={it} className="flex gap-2"><span className="text-tomato">✦</span><span>{it}</span></li>
            ))}
          </ul>
        </section>
      ))}

      {r.links.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 text-xl font-extrabold">🔗 {t("Official & useful links")}</h2>
          <div className="flex flex-wrap gap-2">
            {r.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noreferrer noopener" className="btn btn-sm whitespace-normal text-left">
                {l.label} ↗
              </a>
            ))}
          </div>
        </section>
      )}
      <p className="text-center text-sm text-ink-soft">
        {t("We simplify the navigation between procedures — we don't replace the administrations. Questions?")} <Link to="/community?ask=1" className="font-bold underline">{t("Ask the community")}</Link>.
      </p>
    </div>
  );
}
