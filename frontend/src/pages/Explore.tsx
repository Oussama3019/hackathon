import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { qs } from "../api/client";
import SchoolMap, { RENNES } from "../components/SchoolMap";
import { Empty, ErrorBox, PageHeader } from "../components/ui";
import { t } from "../lib/i18n";
import { SCHOOL_TYPES } from "../lib/meta";
import { useApi } from "../lib/useApi";
import type { School } from "../types";

interface Facets {
  countries: string[];
  cities: string[];
  fields: string[];
  levels: string[];
  types: string[];
}

export default function Explore() {
  const facets = useApi<Facets>("/schools/facets");
  const [f, setF] = useState({ q: "", country: "", city: "", field: "", level: "", school_type: "" });
  const path = useMemo(() => `/schools${qs(f)}`, [f]);
  const schools = useApi<School[]>(path);
  const [selected, setSelected] = useState<number | null>(null);
  const [focus, setFocus] = useState<{ center: [number, number]; zoom: number } | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  const select = (s: School) => {
    setSelected(s.id);
    setFocus({ center: [s.lat, s.lng], zoom: 14 });
  };

  return (
    <div>
      <PageHeader
        kicker={t("school discovery")}
        title={t("Explore")}
        emoji="🧭"
        action={
          <div className="flex gap-2">
            <button className="btn btn-sm" onClick={() => setFocus({ center: RENNES, zoom: 12 })}>🏰 Rennes</button>
            <button className="btn btn-sm" onClick={() => setFocus({ center: [30, -20], zoom: 2 })}>🌍 {t("World")}</button>
          </div>
        }
      >
        {t("Schools and programmes on a map — each one linked to the students who study there.")}
      </PageHeader>

      <div className="card-flat mb-6 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input className="input lg:col-span-2" placeholder={`🔍 ${t("Search a school or a city…")}`} value={f.q} onChange={(e) => set("q", e.target.value)} aria-label={t("Search")} />
        {([
          ["country", "All countries", facets.data?.countries],
          ["field", "All fields", facets.data?.fields],
          ["level", "All levels", facets.data?.levels],
        ] as const).map(([key, label, options]) => (
          <select key={key} className="input" value={f[key]} onChange={(e) => set(key, e.target.value)} aria-label={t(label)}>
            <option value="">{t(label)}</option>
            {options?.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        <select className="input" value={f.school_type} onChange={(e) => set("school_type", e.target.value)} aria-label={t("Type")}>
          <option value="">{t("All types")}</option>
          {facets.data?.types.map((ty) => <option key={ty} value={ty}>{SCHOOL_TYPES[ty] ?? ty}</option>)}
        </select>
      </div>

      {schools.error && <ErrorBox message={schools.error} onRetry={schools.reload} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <SchoolMap schools={schools.data ?? []} selectedId={selected} onSelect={(id) => setSelected(id)} focus={focus} height={560} />
        <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
          <div className="text-sm font-bold text-ink-soft">{t("{n} schools", { n: schools.data?.length ?? 0 })}</div>
          {schools.data?.length === 0 && <Empty emoji="🏫" title={t("No school matches")}>{t("Try fewer filters — or propose a school in Contribute.")}</Empty>}
          {schools.data?.map((s) => (
            <div
              key={s.id}
              onClick={() => select(s)}
              className={`card-flat cursor-pointer p-4 transition ${selected === s.id ? "bg-sun-soft shadow-pop" : "hover:bg-paper"}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl">{s.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-lg font-extrabold leading-tight">{s.short_name}</div>
                  <div className="text-xs text-ink-soft">{s.name !== s.short_name && `${s.name} · `}{s.city}, {s.country}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="chip bg-paper-2">{SCHOOL_TYPES[s.school_type] ?? s.school_type}</span>
                    {s.levels.map((l) => <span key={l} className="chip">{l}</span>)}
                  </div>
                </div>
                <Link to={`/schools/${s.id}`} onClick={(e) => e.stopPropagation()} className="btn btn-sm">{t("Open")}</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
