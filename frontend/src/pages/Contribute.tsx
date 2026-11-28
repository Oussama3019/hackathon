import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { LocationPicker } from "../components/SchoolMap";
import { Chip, PageHeader, useToast } from "../components/ui";
import { t } from "../lib/i18n";
import { SCHOOL_TYPES, timeAgo } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { School, Submission } from "../types";

type Kind = "school" | "company" | "programme";
const KIND_UI: Record<Kind, { label: string; emoji: string }> = {
  school: { label: "A school", emoji: "🏫" },
  company: { label: "A company", emoji: "🏢" },
  programme: { label: "A programme", emoji: "📘" },
};

// labels are English keys: render them with t()
export const STATUS_CHIP: Record<Submission["status"], { label: string; color: "sun" | "mint" | "tomato" }> = {
  PENDING: { label: "⏳ Pending review", color: "sun" },
  APPROVED: { label: "✅ Approved", color: "mint" },
  REJECTED: { label: "✖ Rejected", color: "tomato" },
};

const EMPTY = {
  name: "", city: "Rennes", country: "France", website: "", description: "", school_type: "university",
  fields: "", sector: "", school_id: "", level: "Master", source_url: "", source_label: "Official website",
};

export default function Contribute() {
  const toast = useToast();
  const mine = useApi<Submission[]>("/submissions/mine");
  const schools = useApi<School[]>("/schools");
  const [kind, setKind] = useState<Kind>("school");
  const [f, setF] = useState(EMPTY);
  const [point, setPoint] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<Submission | null>(null);
  const set = (k: keyof typeof EMPTY, v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {
        kind,
        name: f.name,
        description: f.description,
        sources: [{ url: f.source_url, label: f.source_label }],
      };
      if (kind !== "programme") Object.assign(body, { city: f.city, country: f.country, website: f.website || null });
      if (kind === "school")
        Object.assign(body, {
          school_type: f.school_type,
          fields: f.fields.split(",").map((x) => x.trim()).filter(Boolean),
          lat: point?.[0] ?? null,
          lng: point?.[1] ?? null,
        });
      if (kind === "company") body.sector = f.sector;
      if (kind === "programme") Object.assign(body, { school_id: Number(f.school_id), level: f.level, fields: f.fields ? [f.fields] : [] });
      const sub = await api<Submission>("/submissions", { body });
      setLast(sub);
      setF(EMPTY);
      setPoint(null);
      mine.reload();
      toast(t("Thanks! A moderator will review it"), "🙏");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader kicker={t("built by students")} title={t("Contribute")} emoji="➕">
        {t("Missing a school, a company or a programme? Propose it with a source — a moderator checks it before it joins the shared database.")}
      </PageHeader>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <form onSubmit={submit} className="card space-y-5 p-6">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KIND_UI) as Kind[]).map((k) => (
              <button type="button" key={k} onClick={() => setKind(k)} className={`btn ${kind === k ? "btn-sun -rotate-1" : ""}`}>
                {KIND_UI[k].emoji} {t(KIND_UI[k].label)}
              </button>
            ))}
          </div>

          <div>
            <label className="label" htmlFor="c-name">{t("Name")} *</label>
            <input id="c-name" className="input" required minLength={2} value={f.name} onChange={(e) => set("name", e.target.value)}
              placeholder={t(kind === "school" ? "e.g. ESIR — École supérieure d'ingénieurs de Rennes" : kind === "company" ? "e.g. a Rennes start-up" : "e.g. Master — Cybersecurity")} />
          </div>

          {kind === "programme" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="c-school">{t("School")} *</label>
                <select id="c-school" className="input" required value={f.school_id} onChange={(e) => set("school_id", e.target.value)}>
                  <option value="">{t("Choose…")}</option>
                  {schools.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="c-level">{t("Level")} *</label>
                <select id="c-level" className="input" value={f.level} onChange={(e) => set("level", e.target.value)}>
                  {["Bachelor", "Master", "Engineering", "PhD", "Other"].map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="label" htmlFor="c-field">{t("Field")}</label>
                <input id="c-field" className="input" value={f.fields} onChange={(e) => set("fields", e.target.value)} placeholder={t("e.g. Computer Science")} />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="c-city">{t("City")} *</label>
                  <input id="c-city" className="input" required value={f.city} onChange={(e) => set("city", e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="c-country">{t("Country")} *</label>
                  <input id="c-country" className="input" required value={f.country} onChange={(e) => set("country", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="c-web">{t("Official website")} *</label>
                <input id="c-web" className="input" type="url" required value={f.website} onChange={(e) => set("website", e.target.value)} placeholder="https://…" />
              </div>
            </>
          )}

          {kind === "school" && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="c-type">{t("Type")}</label>
                  <select id="c-type" className="input" value={f.school_type} onChange={(e) => set("school_type", e.target.value)}>
                    {Object.entries(SCHOOL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="c-fields">{t("Fields")}</label>
                  <input id="c-fields" className="input" value={f.fields} onChange={(e) => set("fields", e.target.value)} placeholder={t("Engineering, Cybersecurity")} />
                </div>
              </div>
              <div>
                <div className="label">{t("Location")} <span className="font-normal text-ink-soft">— {t("click on the map")} {point && `(${point[0]}, ${point[1]})`}</span></div>
                <LocationPicker value={point} onChange={setPoint} />
              </div>
            </>
          )}
          {kind === "company" && (
            <div>
              <label className="label" htmlFor="c-sector">{t("Sector")}</label>
              <input id="c-sector" className="input" value={f.sector} onChange={(e) => set("sector", e.target.value)} placeholder={t("e.g. Cybersecurity")} />
            </div>
          )}

          <div>
            <label className="label" htmlFor="c-desc">{t("Short description")}</label>
            <textarea id="c-desc" className="input min-h-20" value={f.description} onChange={(e) => set("description", e.target.value)} />
          </div>

          <div className="rounded-2xl border-2 border-dashed border-ink p-4">
            <div className="hand text-xl text-tomato">{t("a source proves it exists")} *</div>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
              <input className="input" type="url" required value={f.source_url} onChange={(e) => set("source_url", e.target.value)} placeholder={t("https://… (official page, registry…)")} aria-label={t("Source URL")} />
              <input className="input" value={f.source_label} onChange={(e) => set("source_label", e.target.value)} aria-label={t("Source label")} />
            </div>
          </div>

          {error && <p className="text-sm font-bold text-tomato">{error}</p>}
          <button className="btn btn-ink w-full text-lg" disabled={busy}>{busy ? t("Sending…") : t("Submit for review 📮")}</button>
        </form>

        <aside className="space-y-5">
          {last && (
            <div className="card animate-pop-in bg-mint-soft p-5">
              <div className="font-extrabold">📮 {t("“{name}” sent for review", { name: last.payload.name })}</div>
              {last.duplicates && last.duplicates.length > 0 ? (
                <p className="mt-2 text-sm">⚠️ {t("It looks similar to: {names}. The moderator will check.", { names: last.duplicates.map((d) => d.name).join(", ") })}</p>
              ) : (
                <p className="mt-2 text-sm">{t("No duplicate found.")} 👍</p>
              )}
            </div>
          )}
          <div className="card-flat p-5">
            <h2 className="text-xl font-extrabold">{t("How it works")}</h2>
            <ol className="mt-3 space-y-2 text-sm">
              <li>1️⃣ {t("You submit an entry with a source.")}</li>
              <li>2️⃣ {t("We automatically look for duplicates.")}</li>
              <li>3️⃣ {t("A moderator approves or rejects it.")}</li>
              <li>4️⃣ {t("Approved schools appear in")} <Link to="/explore" className="font-bold underline">{t("Explore")}</Link>.</li>
            </ol>
            <p className="mt-3 text-xs text-ink-soft">{t("Checking that a school exists is not the same as checking that someone studied there — these are two separate verifications.")}</p>
          </div>
          <div>
            <h2 className="mb-3 text-xl font-extrabold">{t("My contributions")}</h2>
            {mine.data?.length === 0 && <p className="text-sm text-ink-soft">{t("Nothing yet.")}</p>}
            <ul className="space-y-2">
              {mine.data?.map((s) => (
                <li key={s.id} className="card-flat p-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold">{KIND_UI[s.kind].emoji} {s.payload.name}</span>
                    <Chip color={STATUS_CHIP[s.status].color}>{t(STATUS_CHIP[s.status].label)}</Chip>
                  </div>
                  <div className="text-xs text-ink-soft">{timeAgo(s.created_at)}{s.review_note && ` · “${s.review_note}”`}</div>
                  {s.status === "APPROVED" && s.kind === "school" && s.created_entity_id && (
                    <Link to={`/schools/${s.created_entity_id}`} className="mt-1 inline-block text-sm font-bold underline">{t("See it in Explore →")}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
