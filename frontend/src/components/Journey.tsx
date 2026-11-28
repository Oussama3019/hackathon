import { Link } from "react-router-dom";
import { t } from "../lib/i18n";
import type { EducationRecord } from "../types";

const STEP = {
  PAST: { label: "Past", cls: "bg-paper-2", note: "where I come from" },
  CURRENT: { label: "Present", cls: "bg-sun", note: "where I am" },
  TARGET: { label: "Future", cls: "bg-lilac", note: "where I'm heading" },
} as const;

/** Past → Present → Future timeline (the core of the profile). */
export default function Journey({ education, compact = false }: { education: EducationRecord[]; compact?: boolean }) {
  const order = { PAST: 0, CURRENT: 1, TARGET: 2 };
  const items = [...education].sort((a, b) => order[a.status] - order[b.status] || (a.start_year ?? 0) - (b.start_year ?? 0));
  if (!items.length) return <p className="text-sm text-ink-soft">{t("No schools yet.")}</p>;
  return (
    <ol className={`relative grid gap-4 ${compact ? "" : "md:grid-cols-3"}`}>
      {items.map((e, i) => (
        <li key={e.id} className="relative">
          {!compact && i < items.length - 1 && (
            <span className="absolute -right-4 top-10 hidden text-2xl md:block" aria-hidden>
              →
            </span>
          )}
          <div className={`card-flat h-full p-4`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`chip ${STEP[e.status].cls}`}>{t(STEP[e.status].label)}</span>
              <span className="hand text-lg text-ink-soft">{t(STEP[e.status].note)}</span>
            </div>
            <Link to={`/schools/${e.school.id}`} className="mt-3 flex items-center gap-2 font-display text-lg font-extrabold hover:underline">
              <span>{e.school.emoji}</span>
              {e.school.short_name}
            </Link>
            <div className="text-sm">{e.programme}</div>
            <div className="mt-1 text-xs text-ink-soft">
              {e.school.city}, {e.school.country}
              {e.start_year && ` · ${e.start_year}${e.end_year ? `–${e.end_year}` : ""}`}
            </div>
            {e.status !== "TARGET" && (
              <div className="mt-2 text-[11px] text-ink-soft">
                {e.attendance_verified ? `✅ ${t("attendance verified")}` : t("self-declared")}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
