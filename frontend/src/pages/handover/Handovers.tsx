import { Link } from "react-router-dom";
import ArrivalForm from "../../components/handover/ArrivalForm";
import { Avatar, Empty, ErrorBox, Loading, PageHeader } from "../../components/ui";
import { ITEM_KIND, dayText, fromNow } from "../../lib/handover";
import { useApi } from "../../lib/useApi";
import type { Arrival, HandoverBrief } from "../../types";

/** Everyone leaving my city soon, best match first — and my own side (arriving or leaving). */
export default function Handovers() {
  const list = useApi<{ city: string; arrival: Arrival | null; handovers: HandoverBrief[] }>("/handovers");
  const mine = useApi<{ handover: HandoverBrief | null; pending: number }>("/handovers/mine");
  const city = list.data?.city ?? "your city";

  return (
    <div className="space-y-8">
      <PageHeader kicker="pass it on" title={`Leaving & arriving in ${city}`} emoji="🔁">
        Every semester, students leave {city} as others arrive. Take over their room, their bike and their tips — or
        pass yours on to the next one.
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="card-flat bg-sky-soft p-4">
          <h2 className="font-extrabold">🛬 I'm arriving</h2>
          <div className="mt-2">
            {list.data && <ArrivalForm arrival={list.data.arrival} onSaved={() => list.reload()} />}
          </div>
        </section>
        <section className="card-flat bg-mint-soft p-4">
          <h2 className="font-extrabold">🛫 I'm leaving</h2>
          {mine.data?.handover ? (
            <p className="mt-2 text-sm">
              You leave {fromNow(mine.data.handover.leaving_on)} · {mine.data.handover.items_available} things still to pass on
              {mine.data.pending > 0 && <> · <b>{mine.data.pending} request{mine.data.pending > 1 ? "s" : ""} waiting</b></>}
              <Link to="/handovers/mine" className="btn btn-sm btn-ink ml-2 mt-2">Manage my handover →</Link>
            </p>
          ) : (
            <p className="mt-2 text-sm">
              Your room, your bike, your tips: someone arriving needs exactly that.
              <Link to="/handovers/mine" className="btn btn-sm btn-ink ml-2 mt-2">Pass mine on →</Link>
            </p>
          )}
        </section>
      </div>

      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {list.loading && !list.data && <Loading label="Finding who's leaving…" />}
      {list.data?.handovers.length === 0 && (
        <Empty emoji="🧳" title={`Nobody leaving ${city} yet`}>Check again soon — students publish their handover a few weeks before they leave.</Empty>
      )}

      <div className="space-y-3">
        {list.data?.handovers.map((h) => (
          <Link key={h.id} to={`/handovers/${h.id}`} className="card card-hover flex flex-wrap items-center gap-4 p-4">
            <Avatar profile={h.profile} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="font-display text-xl font-extrabold">
                {h.profile.full_name.split(" ")[0]} leaves {fromNow(h.leaving_on)}
              </div>
              <div className="text-sm text-ink-soft">
                {dayText(h.leaving_on)}
                {h.school && <> · {h.school.emoji} {h.school.short_name}</>}
                {h.heading_to && <> · off to {h.heading_to}</>}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {h.preview.map((p) => (
                  <span key={p.title} className="chip bg-white">{ITEM_KIND[p.kind].emoji} {p.title}</span>
                ))}
                {h.items_available > h.preview.length && <span className="chip bg-paper-2">+{h.items_available - h.preview.length}</span>}
              </div>
            </div>
            {h.match && (
              <div className="text-right">
                <span className="chip bg-mint px-3 py-1 text-base">{h.match.percent}%</span>
                <div className="mt-1 max-w-56 text-xs text-ink-soft">{h.match.reasons[0]}</div>
              </div>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
