import { Link } from "react-router-dom";
import { t } from "../../lib/i18n";
import { CATEGORY_META, KIND_META, STATUS_META, modeLabel, priceLabel, whenLabel } from "../../lib/quests";
import type { QuestCard } from "../../types";
import { Avatar } from "../ui";

const WHO: Record<string, string> = {
  "the student who helps": "for the helper",
  "the organiser": "for the host",
  "each attendee": "per person",
  "each verified contribution": "per chapter",
};

/** Tear-off tabs: one per spot for activities (taken spots are torn off), a reward strip otherwise. */
function TearOffs({ q }: { q: QuestCard }) {
  const open = ["OPEN", "JOINED", "IN_PROGRESS"].includes(q.status);
  if (q.category === "social" && q.max_participants && open) {
    const shown = Math.min(q.max_participants, 8);
    const taken = Math.min(q.participants_count, shown);
    return (
      <div className="tearoffs" aria-label={t("{left} of {max} spots left", { left: q.spots_left ?? 0, max: q.max_participants })}>
        {Array.from({ length: shown }, (_, i) => (
          <span key={i} className={i < taken ? "torn" : ""}>
            {i < taken ? "·" : t("JOIN")}
          </span>
        ))}
      </div>
    );
  }
  return (
    <div className="tearoffs">
      <span className="bg-paper/60">+{q.reward.xp} XP</span>
      <span className="bg-paper/60">+{q.reward.coins} 🪙</span>
      <span className="bg-paper/60 !text-[0.62rem] text-ink-soft">{t(WHO[q.reward.who] ?? "reward")}</span>
    </div>
  );
}

export function StatusStamp({ status, className = "" }: { status: QuestCard["status"]; className?: string }) {
  const meta = STATUS_META[status];
  if (!meta.stamp) return null;
  return <span className={`stamp ${meta.color} ${className}`}>{meta.stamp}</span>;
}

export default function QuestFlyer({ q, compact = false, hideChain = false, preview = false }: { q: QuestCard; compact?: boolean; hideChain?: boolean; preview?: boolean }) {
  const cat = CATEGORY_META[q.category];
  const kind = KIND_META[q.kind] ?? KIND_META.other;
  const when = whenLabel(q);
  const price = priceLabel(q);
  const content = (
    <>
      <span className={`pushpin ${cat.pin}`} aria-hidden />
      <div className="flex flex-1 flex-col gap-2 p-4 pt-5">
        <div className="flex items-start justify-between gap-2">
          <span className="kicker min-w-0 truncate text-ink-soft">
            {cat.emoji} {cat.short} · {kind.label} · {modeLabel(q)}
          </span>
          {STATUS_META[q.status].stamp ? (
            <StatusStamp status={q.status} className="shrink-0 animate-stamp" />
          ) : q.sponsor ? (
            <span className="kicker shrink-0 rounded bg-ink px-1.5 py-0.5 text-paper">{t("Sponsored")}</span>
          ) : (
            q.my_role && (
              <span className="kicker shrink-0 rounded bg-sun px-1.5 py-0.5">
                {q.my_role === "creator" ? t("yours") : q.my_role === "waitlisted" ? t("waiting list") : t("joined")}
              </span>
            )
          )}
        </div>
        <h3 className="font-display text-lg font-extrabold leading-snug group-hover:underline">{q.title}</h3>
        <div className="mono flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
          <span>📍 {q.online ? t("online") : q.area || q.city}</span>
          {when && <span>🗓 {when}</span>}
          {price && <span className="font-bold text-ink">{price}</span>}
        </div>
        {!compact && <p className="line-clamp-2 text-sm text-ink-soft">{q.excerpt}</p>}
        {/* one link to the bigger picture: my roadmap step first, else the community chain */}
        {q.for_step ? (
          <span className="kicker w-fit max-w-full truncate rounded bg-mint-soft px-1.5 py-0.5 text-ink" title="Helps with a step of your journey">
            🗺️ {q.for_step.title}
          </span>
        ) : q.chain && !hideChain && (
          <span className="kicker text-tomato">
            {q.chain.emoji} {t("stop {pos}/{total}", { pos: q.chain.position, total: q.chain.total })} · {q.chain.title}
          </span>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="flex min-w-0 items-center gap-2 text-xs">
            <Avatar profile={q.creator} size="sm" />
            <span className="truncate font-bold">{q.creator.full_name.split(" ")[0]}</span>
          </span>
          <span className="mono shrink-0 text-xs text-ink-soft">
            {q.participants_count > 0 && t("{n} joined", { n: q.participants_count })}
            {q.spots_left !== null && q.category === "social" && ` · ${t("{n} left", { n: q.spots_left })}`}
          </span>
        </div>
      </div>
      <TearOffs q={q} />
    </>
  );
  return preview ? <article className="flyer">{content}</article> : (
    <Link to={`/quests/${q.id}`} className="flyer group">{content}</Link>
  );
}
