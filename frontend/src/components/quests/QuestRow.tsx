import { Link } from "react-router-dom";
import { t } from "../../lib/i18n";
import { COLOR_SOFT } from "../../lib/meta";
import { CATEGORY_META, KIND_META, modeLabel, whenLabel } from "../../lib/quests";
import type { QuestCard } from "../../types";

/** One quest on one line — used inside roadmap steps, where a full flyer would be too much. */
export default function QuestRow({ q }: { q: QuestCard }) {
  const cat = CATEGORY_META[q.category];
  const kind = KIND_META[q.kind] ?? KIND_META.other;
  const when = whenLabel(q);
  const badge =
    q.my_role === "creator" ? t("yours") : q.my_role === "participant" ? t("joined") : q.my_role === "waitlisted" ? t("waiting") : null;
  return (
    <Link
      to={`/quests/${q.id}`}
      className="flex items-center gap-3 rounded-xl border-2 border-ink bg-white p-2.5 transition hover:-translate-y-0.5 hover:shadow-pop-sm"
    >
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border-2 border-ink text-lg ${COLOR_SOFT[cat.color]}`}>
        {kind.emoji}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{q.title}</span>
        <span className="mono block truncate text-xs text-ink-soft">
          {modeLabel(q)} · {q.creator.full_name.split(" ")[0]}
          {when ? ` · ${when}` : q.area ? ` · ${q.area}` : ""}
        </span>
      </span>
      {badge ? (
        <span className="kicker shrink-0 rounded bg-sun px-1.5 py-0.5">{badge}</span>
      ) : (
        <span className="shrink-0 text-lg" aria-hidden>→</span>
      )}
    </Link>
  );
}
