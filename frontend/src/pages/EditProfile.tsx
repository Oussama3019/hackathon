import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { Avatar, PageHeader, useToast } from "../components/ui";
import { useAuth } from "../lib/auth";
import { t } from "../lib/i18n";
import { COLOR_BG, STATUS_LABEL } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { Color, Company, EduStatus, Intent, Profile, School, Tag } from "../types";

const EMOJIS = ["🦊", "🐙", "🐢", "🦉", "🐻", "🐝", "🐳", "🦁", "🐧", "🌵", "🍄", "🚀"];
const COLORS: Color[] = ["sun", "tomato", "mint", "lilac", "sky", "pink"];
const INTENTS: { key: Intent; label: string; cls: string }[] = [
  { key: "SEEKING", label: "🔎 I'm looking for help with", cls: "bg-tomato" },
  { key: "INTERESTED_IN", label: "✨ I'm interested in", cls: "bg-lilac" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-2xl font-extrabold">{t(title)}</h2>
      {children}
    </section>
  );
}

export default function EditProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const schools = useApi<School[]>("/schools");
  const companies = useApi<Company[]>("/companies");
  const tags = useApi<Tag[]>("/tags");
  const [form, setForm] = useState(() => ({
    full_name: user?.full_name ?? "",
    headline: user?.headline ?? "",
    bio: user?.bio ?? "",
    avatar_emoji: user?.avatar_emoji ?? "🦊",
    avatar_color: (user?.avatar_color ?? "sun") as Color,
    origin_country: user?.origin_country ?? "",
    city_current: user?.city_current ?? "",
    city_destination: user?.city_destination ?? "",
    study_year: user?.study_year ?? "",
    is_international: user?.is_international ?? false,
    needs_visa: user?.needs_visa ?? false,
    housing_status: user?.housing_status ?? "not_needed",
    arrival_stage: user?.arrival_stage ?? "settled",
    internship_status: user?.internship_status ?? "not_looking",
  }));
  const [edu, setEdu] = useState({ school_id: "", programme: "", status: "TARGET" as EduStatus, start_year: "", end_year: "" });
  const [exp, setExp] = useState({ company_id: "", title: "", year: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;
  const set = (k: keyof typeof form, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const call = async (fn: () => Promise<Profile>, msg: string) => {
    setError(null);
    try {
      setUser(await fn());
      toast(t(msg), "✅");
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await call(() => api<Profile>("/profiles/me", { method: "PATCH", body: form }), "Profile saved — roadmap updated");
    setSaving(false);
    if (ok) navigate("/home");
  };

  const hasTag = (slug: string, intent: Intent) => user.tags.some((x) => x.slug === slug && x.intent === intent);
  const toggleTag = (slug: string, intent: Intent) => {
    const current = user.tags.map((x) => ({ slug: x.slug, intent: x.intent }));
    const next = hasTag(slug, intent)
      ? current.filter((x) => !(x.slug === slug && x.intent === intent))
      : [...current, { slug, intent }];
    call(() => api<Profile>("/profiles/me/tags", { method: "PUT", body: { tags: next } }), "Tags updated");
  };

  const addEducation = (e: FormEvent) => {
    e.preventDefault();
    call(
      () =>
        api<Profile>("/profiles/me/education", {
          body: {
            school_id: Number(edu.school_id),
            programme: edu.programme,
            status: edu.status,
            start_year: edu.start_year ? Number(edu.start_year) : null,
            end_year: edu.end_year ? Number(edu.end_year) : null,
          },
        }),
      "School added to your journey"
    ).then((ok) => ok && setEdu({ school_id: "", programme: "", status: "TARGET", start_year: "", end_year: "" }));
  };

  const addExperience = (e: FormEvent) => {
    e.preventDefault();
    call(
      () =>
        api<Profile>("/profiles/me/experiences", {
          body: { company_id: Number(exp.company_id), title: exp.title, year: exp.year ? Number(exp.year) : null },
        }),
      "Experience added"
    ).then((ok) => ok && setExp({ company_id: "", title: "", year: "" }));
  };

  return (
    <div className="space-y-8">
      <PageHeader kicker={t("your story")} title={t("Edit my journey")} emoji="✏️" action={<Link to={`/profile/${user.id}`} className="btn">{t("View profile")}</Link>}>
        {t("Your situation drives your roadmap and who we recommend to you.")}
      </PageHeader>
      {error && <p className="card-flat bg-tomato-soft p-3 font-bold">{error}</p>}

      <form onSubmit={save}>
        <Section title="📍 My situation">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {(["arrival_stage", "housing_status", "internship_status"] as const).map((field) => (
              <fieldset key={field}>
                <legend className="label">{t(field === "arrival_stage" ? "Arrival" : field === "housing_status" ? "Housing" : "Internship")}</legend>
                <div className="flex flex-col gap-2">
                  {Object.entries(STATUS_LABEL[field]).map(([value, label]) => (
                    <label key={value} className={`btn btn-sm justify-start ${form[field] === value ? "btn-sun" : ""}`}>
                      <input type="radio" className="sr-only" name={field} checked={form[field] === value} onChange={() => set(field, value)} />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="label" htmlFor="city_current">{t("Current city")}</label>
              <input id="city_current" className="input" value={form.city_current} onChange={(e) => set("city_current", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="city_destination">{t("Destination city")}</label>
              <input id="city_destination" className="input" value={form.city_destination} onChange={(e) => set("city_destination", e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="origin">{t("Home country")}</label>
              <input id="origin" className="input" value={form.origin_country} onChange={(e) => set("origin_country", e.target.value)} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <label className={`btn btn-sm ${form.is_international ? "bg-sky" : ""}`}>
              <input type="checkbox" className="sr-only" checked={form.is_international} onChange={(e) => set("is_international", e.target.checked)} />
              {form.is_international ? "✅" : "⬜"} {t("I'm an international student")}
            </label>
            <label className={`btn btn-sm ${form.needs_visa ? "bg-sky" : ""}`}>
              <input type="checkbox" className="sr-only" checked={form.needs_visa} onChange={(e) => set("needs_visa", e.target.checked)} />
              {form.needs_visa ? "✅" : "⬜"} {t("I need a student visa")}
            </label>
          </div>
        </Section>

        <div className="mt-8">
          <Section title="🪪 About me">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar profile={{ ...form, full_name: form.full_name }} size="xl" />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {EMOJIS.map((e) => (
                    <button type="button" key={e} onClick={() => set("avatar_emoji", e)} className={`h-9 w-9 rounded-full border-2 text-lg ${form.avatar_emoji === e ? "border-ink bg-sun-soft" : "border-transparent"}`}>
                      {e}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {COLORS.map((c) => (
                    <button type="button" key={c} aria-label={c} onClick={() => set("avatar_color", c)} className={`h-7 w-7 rounded-full border-2 border-ink ${COLOR_BG[c]} ${form.avatar_color === c ? "ring-4 ring-ink/30" : ""}`} />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">{t("Name")}</label>
                <input id="name" className="input" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="year">{t("Year of study")}</label>
                <input id="year" className="input" value={form.study_year} onChange={(e) => set("study_year", e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor="headline">{t("Headline")}</label>
                <input id="headline" className="input" value={form.headline} onChange={(e) => set("headline", e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="label" htmlFor="bio">{t("Bio")}</label>
                <textarea id="bio" className="input min-h-24" value={form.bio} onChange={(e) => set("bio", e.target.value)} />
              </div>
            </div>
          </Section>
        </div>
        <div className="sticky bottom-20 z-10 mt-4 flex justify-end md:bottom-4">
          <button className="btn btn-ink text-lg" disabled={saving}>
            {saving ? t("Saving…") : `💾 ${t("Save & update my roadmap")}`}
          </button>
        </div>
      </form>

      <Section title="🎓 Schools — past, present, future">
        <ul className="space-y-2">
          {user.education.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink/20 p-3">
              <span className={`chip ${e.status === "PAST" ? "bg-paper-2" : e.status === "CURRENT" ? "bg-sun" : "bg-lilac"}`}>{t(e.status === "PAST" ? "Past" : e.status === "CURRENT" ? "Current" : "Target")}</span>
              <b>{e.school.emoji} {e.school.short_name}</b>
              <span className="text-sm text-ink-soft">{e.programme}</span>
              <button className="btn btn-sm ml-auto" onClick={() => call(() => api<Profile>(`/profiles/me/education/${e.id}`, { method: "DELETE" }), "Removed")}>
                {t("Remove")}
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addEducation} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_auto_auto_auto_auto]">
          <select className="input" required value={edu.school_id} onChange={(e) => setEdu({ ...edu, school_id: e.target.value })} aria-label={t("School")}>
            <option value="">{t("Choose a school…")}</option>
            {schools.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input className="input" placeholder={t("Programme")} value={edu.programme} onChange={(e) => setEdu({ ...edu, programme: e.target.value })} aria-label={t("Programme")} />
          <select className="input" value={edu.status} onChange={(e) => setEdu({ ...edu, status: e.target.value as EduStatus })} aria-label={t("Status")}>
            <option value="PAST">{t("Past")}</option>
            <option value="CURRENT">{t("Current")}</option>
            <option value="TARGET">{t("Target")}</option>
          </select>
          <input className="input w-24" placeholder={t("From")} inputMode="numeric" value={edu.start_year} onChange={(e) => setEdu({ ...edu, start_year: e.target.value })} aria-label={t("Start year")} />
          <input className="input w-24" placeholder={t("To")} inputMode="numeric" value={edu.end_year} onChange={(e) => setEdu({ ...edu, end_year: e.target.value })} aria-label={t("End year")} />
          <button className="btn btn-sun">{t("Add")}</button>
        </form>
        <p className="mt-2 text-sm text-ink-soft">
          {t("School missing?")} <Link to="/contribute" className="font-bold underline">{t("Propose it")}</Link> — {t("a moderator will check it.")}
        </p>
      </Section>

      <Section title="🏷️ Needs & interests">
        <div className="space-y-5">
          {INTENTS.map((intent) => (
            <div key={intent.key}>
              <div className="label">{t(intent.label)}</div>
              <div className="flex flex-wrap gap-2">
                {tags.data
                  ?.filter((tag) => (intent.key === "INTERESTED_IN" ? tag.kind === "skill" : true))
                  .map((tag) => (
                    <button key={tag.slug} type="button" onClick={() => toggleTag(tag.slug, intent.key)} className={`chip cursor-pointer ${hasTag(tag.slug, intent.key) ? intent.cls : "bg-white opacity-70 hover:opacity-100"}`}>
                      {tag.kind === "need" ? "★ " : ""}
                      {t(tag.label)}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="💼 Internships & experience">
        <ul className="space-y-2">
          {user.experiences.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink/20 p-3">
              <b>{x.title}</b>
              <span className="text-sm text-ink-soft">{x.company.name} · {x.year}</span>
              <button className="btn btn-sm ml-auto" onClick={() => call(() => api<Profile>(`/profiles/me/experiences/${x.id}`, { method: "DELETE" }), "Removed")}>
                {t("Remove")}
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addExperience} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto_auto]">
          <select className="input" required value={exp.company_id} onChange={(e) => setExp({ ...exp, company_id: e.target.value })} aria-label={t("Company")}>
            <option value="">{t("Company…")}</option>
            {companies.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className="input" required minLength={2} placeholder={t("Role, e.g. Data intern")} value={exp.title} onChange={(e) => setExp({ ...exp, title: e.target.value })} aria-label={t("Role")} />
          <input className="input w-24" placeholder={t("Year")} inputMode="numeric" value={exp.year} onChange={(e) => setExp({ ...exp, year: e.target.value })} aria-label={t("Year")} />
          <button className="btn btn-sun">{t("Add")}</button>
        </form>
      </Section>
    </div>
  );
}
