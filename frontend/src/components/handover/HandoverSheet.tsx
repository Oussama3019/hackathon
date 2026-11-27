import { Link } from "react-router-dom";
import { dayText, fromNow } from "../../lib/handover";
import type { Handover } from "../../types";
import { Avatar } from "../ui";
import ItemRow from "./ItemRow";

/**
 * A student who leaves and what they pass on.
 * `limit` shows only the first items (home page); the full page shows everything and the note.
 */
export default function HandoverSheet({
  h,
  onChange,
  limit,
  kicker,
}: {
  h: Handover;
  onChange: (h: Handover) => void;
  limit?: number;
  kicker?: string;
}) {
  const first = h.profile.full_name.split(" ")[0];
  // what I received first, then what is still available, then what went to someone else
  const rank = (i: Handover["items"][number]) => (i.my_request === "ACCEPTED" ? 0 : i.status === "AVAILABLE" ? 1 : 2);
  const items = [...h.items].sort((a, b) => rank(a) - rank(b));
  const received = h.items.filter((i) => i.my_request === "ACCEPTED");
  const shown = limit ? items.slice(0, limit) : items;
  return (
    <section className="card overflow-hidden">
      <div className="border-b-2 border-dashed border-ink/20 bg-mint-soft/60 p-4 sm:p-5">
        {kicker && <div className="kicker mb-2 text-tomato">{kicker}</div>}
        <div className="flex flex-wrap items-center gap-4">
          <Link to={`/profile/${h.profile.id}`}><Avatar profile={h.profile} size="lg" /></Link>
          {/* phones: avatar and match on one row, the title below at full width */}
          <div className="order-last min-w-0 basis-full sm:order-none sm:basis-0 sm:flex-1">
            <h2 className="font-display text-2xl font-extrabold leading-tight">
              {h.mine ? "You leave" : `${first} leaves`} {h.city} {fromNow(h.leaving_on)}
            </h2>
            <p className="text-sm text-ink-soft">
              {dayText(h.leaving_on)}
              {h.school && <> · {h.school.emoji} {h.school.short_name}</>}
              {h.heading_to && <> · off to {h.heading_to}</>}
            </p>
          </div>
          {h.match && <span className="chip ml-auto bg-mint px-3 py-1 text-base">{h.match.percent}% match</span>}
        </div>
        {received.length > 0 && (
          <p className="mt-3 rounded-xl border-2 border-ink bg-sun p-2 text-sm font-bold">
            🎉 Passed on to you by {first}: {received.map((i) => `“${i.title}”`).join(", ")} —{" "}
            <Link to="/inbox" className="underline">organise it in your inbox</Link>
          </p>
        )}
        {h.match && h.match.reasons.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {h.match.reasons.map((r) => <li key={r} className="chip bg-white">✓ {r}</li>)}
          </ul>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {!limit && h.note && (
          <blockquote className="rounded-2xl border-2 border-dashed border-ink bg-sun-soft p-4">
            <div className="kicker text-ink-soft">what I wish I'd known</div>
            <p className="hand mt-1 text-2xl leading-snug">“{h.note}”</p>
          </blockquote>
        )}
        <div>
          <div className="kicker mb-2 text-ink-soft">
            {h.mine ? "What you pass on" : `What ${first} passes on`} · {h.items_available} of {h.items_total} still available
          </div>
          <ul className="space-y-2">
            {shown.map((i) => <ItemRow key={i.id} item={i} owner={h.mine} ownerName={first} onChange={onChange} />)}
          </ul>
        </div>
        {limit && h.items.length > limit && (
          <Link to={`/handovers/${h.id}`} className="btn btn-sm w-full">
            See all {h.items.length} things {first} passes on, and their tips →
          </Link>
        )}
      </div>
    </section>
  );
}
