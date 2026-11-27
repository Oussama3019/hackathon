import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { ITEM_KIND, priceText } from "../../lib/handover";
import { COLOR_SOFT } from "../../lib/meta";
import type { Earned, Handover, HandoverItem } from "../../types";
import { celebrate } from "../quests/RewardBurst";
import { Avatar, useToast } from "../ui";

/**
 * One thing a leaving student passes on.
 * - arriving student: "Take it over" (with an optional message), then the status of their request;
 * - the student who leaves (`owner`): who asked, with Accept / Decline.
 */
export default function ItemRow({
  item,
  owner = false,
  ownerName,
  onChange,
}: {
  item: HandoverItem;
  owner?: boolean;
  ownerName: string;
  onChange: (h: Handover) => void;
}) {
  const kind = ITEM_KIND[item.kind];
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const taken = item.status === "TAKEN";

  const run = async <T,>(fn: () => Promise<T>) => {
    setBusy(true);
    try {
      return await fn();
    } catch (e: any) {
      toast(e.message, "⚠️");
    } finally {
      setBusy(false);
    }
  };

  const request = () =>
    run(async () => {
      const h = await api<Handover>(`/handover-items/${item.id}/requests`, { body: { message } });
      setAsking(false);
      toast(`Sent! ${ownerName} will get back to you.`, "📨");
      onChange(h);
    });

  const answer = (requestId: number, accept: boolean, name: string) =>
    run(async () => {
      const res = await api<{ handover: Handover; earned: Earned[] }>(
        `/handover-requests/${requestId}/${accept ? "accept" : "decline"}`, { method: "POST" });
      if (accept) {
        celebrate(res.earned);
        toast(`Passed on to ${name} — you can now chat in your inbox`, "🔁");
      }
      onChange(res.handover);
    });

  const remove = () =>
    run(async () => onChange(await api<Handover>(`/handovers/mine/items/${item.id}`, { method: "DELETE" })));

  return (
    <li className={`rounded-2xl border-2 border-ink bg-white p-3 ${taken && !owner && item.my_request !== "ACCEPTED" ? "opacity-60" : ""}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-ink text-2xl ${COLOR_SOFT[kind.color]}`}>
          {kind.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-bold">{item.title}</span>
            <span className="mono text-sm font-bold">{priceText(item)}</span>
          </div>
          {item.description && <p className="mt-0.5 text-sm text-ink-soft">{item.description}</p>}

          {/* arriving student */}
          {!owner && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {item.my_request === "ACCEPTED" ? (
                <>
                  <span className="chip bg-mint">It's yours 🎉</span>
                  <Link to="/inbox" className="text-sm font-bold underline">Chat with {ownerName} →</Link>
                </>
              ) : taken ? (
                <span className="text-sm text-ink-soft">Taken by {item.taken_by?.full_name.split(" ")[0]}</span>
              ) : item.my_request === "PENDING" ? (
                <span className="chip bg-sun-soft">Asked ✓ · waiting for {ownerName}</span>
              ) : item.my_request === "DECLINED" ? (
                <span className="text-sm text-ink-soft">{ownerName} gave it to someone else</span>
              ) : asking ? null : (
                <button className="btn btn-sm btn-sun" onClick={() => setAsking(true)}>🔁 Take it over</button>
              )}
              {!taken && item.requests_count > 0 && item.my_request === null && (
                <span className="mono text-xs text-ink-soft">{item.requests_count} already asked</span>
              )}
            </div>
          )}
          {asking && (
            <div className="mt-2 space-y-2">
              <textarea
                className="input text-sm"
                rows={2}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Say hi to ${ownerName}: when you arrive, why it would help… (optional)`}
                autoFocus
              />
              <div className="flex gap-2">
                <button className="btn btn-sm btn-ink" onClick={request} disabled={busy}>Send request</button>
                <button className="btn btn-sm" onClick={() => setAsking(false)} disabled={busy}>Cancel</button>
              </div>
            </div>
          )}

          {/* the student who leaves */}
          {owner && (
            <div className="mt-2 space-y-2">
              {taken ? (
                <span className="chip bg-mint">Passed on to {item.taken_by?.full_name.split(" ")[0]} ✓</span>
              ) : (item.requests ?? []).filter((r) => r.status === "PENDING").length === 0 ? (
                <div className="flex items-center gap-3 text-sm text-ink-soft">
                  Nobody asked yet.
                  <button className="font-bold underline" onClick={remove} disabled={busy}>remove</button>
                </div>
              ) : null}
              {(item.requests ?? []).filter((r) => r.status === "PENDING").map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-sun-soft p-2">
                  <Avatar profile={r.profile} size="sm" />
                  <div className="min-w-0 flex-1 text-sm">
                    <Link to={`/profile/${r.profile.id}`} className="font-bold hover:underline">{r.profile.full_name}</Link>
                    {r.message && <span className="text-ink-soft"> — “{r.message}”</span>}
                  </div>
                  {!taken && (
                    <div className="flex gap-1.5">
                      <button className="btn btn-sm btn-mint" disabled={busy} onClick={() => answer(r.id, true, r.profile.full_name.split(" ")[0])}>
                        Pass it on
                      </button>
                      <button className="btn btn-sm" disabled={busy} onClick={() => answer(r.id, false, r.profile.full_name.split(" ")[0])}>
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
