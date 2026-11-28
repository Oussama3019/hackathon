import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { Empty, ErrorBox, Loading, Modal, PageHeader, useToast } from "../../components/ui";
import { t } from "../../lib/i18n";
import { shortDate } from "../../lib/quests";
import { useApi } from "../../lib/useApi";
import type { Redemption, ShopReward, Wallet } from "../../types";

export function LevelBar({ level }: { level: Wallet["level"] }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-display text-2xl font-extrabold">{t("Level {n}", { n: level.level })} · {t(level.name)}</span>
        <span className="mono text-sm">{level.xp} XP</span>
      </div>
      <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-white">
        <div className="h-full bg-lilac transition-all" style={{ width: `${level.progress}%` }} />
      </div>
      <div className="mt-1 text-xs text-ink-soft">
        {level.next_at ? t("{xp} XP to level {n}", { xp: level.next_at - level.xp, n: level.level + 1 }) : t("Max level reached")}
      </div>
    </div>
  );
}

export default function Rewards() {
  const wallet = useApi<Wallet>("/me/rewards");
  const shop = useApi<{ coins: number; rewards: ShopReward[] }>("/rewards");
  const toast = useToast();
  const [busy, setBusy] = useState<number | null>(null);
  const [ticket, setTicket] = useState<Redemption | null>(null);

  if ((wallet.loading && !wallet.data) || (shop.loading && !shop.data)) return <Loading />;
  if (wallet.error) return <ErrorBox message={wallet.error} onRetry={wallet.reload} />;
  const w = wallet.data!;

  const redeem = async (r: ShopReward) => {
    setBusy(r.id);
    try {
      const res = await api<{ redemption: Redemption }>(`/rewards/${r.id}/redeem`, { method: "POST" });
      setTicket(res.redemption);
      wallet.reload();
      shop.reload();
      window.dispatchEvent(new Event("gs:wallet"));
    } catch (e: any) {
      toast(e.message, "⚠️");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-10">
      <PageHeader kicker={t("for genuine help")} title={t("Rewards")} emoji="🪙">
        {t("XP shows how much you've contributed. Campus Coins can be spent at partner places in town.")}
      </PageHeader>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card space-y-5 p-6">
          <LevelBar level={w.level} />
          <div className="flex flex-wrap gap-2">
            {w.badges.length ? w.badges.map((b) => <span key={b.key} className="chip bg-sun-soft px-3 py-1 text-sm">{b.emoji} {t(b.label)}</span>)
              : <span className="text-sm text-ink-soft">{t("Badges appear as your verified activity grows.")}</span>}
          </div>
          <dl className="mono grid grid-cols-3 gap-3 text-center text-xs">
            {[["quests", w.stats.quests_completed], ["helped", w.stats.students_helped], ["cards", w.stats.knowledge_cards]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-paper p-2"><dd className="font-display text-2xl font-extrabold">{v}</dd><dt className="text-ink-soft">{t(String(k))}</dt></div>
            ))}
          </dl>
        </div>
        <div className="card flex flex-col items-center justify-center bg-sun p-6 text-center">
          <div className="text-5xl">🪙</div>
          <div className="mt-2 font-display text-6xl font-extrabold">{w.coins}</div>
          <div className="kicker">Campus Coins</div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-2xl font-extrabold">🎟️ {t("Rewards shop")}</h2>
          <span className="kicker text-ink-soft">{t("demo partners · fictional coupons")}</span>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shop.data?.rewards.map((r) => (
            <div key={r.id} className={`coupon flex flex-col p-5 ${r.available ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="text-4xl">{r.emoji}</span>
                <span className="mono rounded-full border-2 border-ink bg-sun px-2.5 py-0.5 text-sm font-bold">{r.coin_cost} 🪙</span>
              </div>
              <h3 className="mt-3 font-display text-xl font-extrabold leading-tight">{r.title}</h3>
              <div className="text-sm font-bold">{r.partner_name}</div>
              <p className="mt-1 flex-1 text-sm text-ink-soft">{r.description}</p>
              <div className="mono mt-3 text-[11px] text-ink-soft">
                {r.stock > 0 ? t("{n} left", { n: r.stock }) : t("sold out")}{r.expiry_date && ` · ${t("until {date}", { date: shortDate(r.expiry_date) })}`}
              </div>
              <button className={`btn mt-3 ${r.affordable && r.available ? "btn-ink" : ""}`} disabled={!r.available || !r.affordable || busy === r.id} onClick={() => redeem(r)}>
                {!r.available ? t("Sold out") : r.affordable ? t("Redeem") : t("{n} more coins needed", { n: r.coin_cost - (shop.data?.coins ?? 0) })}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl font-extrabold">{t("My coupons")}</h2>
          {w.redemptions.length === 0 && <Empty emoji="🎟️" title={t("No coupon yet")} />}
          <ul className="space-y-2">
            {w.redemptions.map((x) => (
              <li key={x.id} className="coupon flex items-center gap-3 px-5 py-3">
                <span className="text-2xl">{x.reward.emoji}</span>
                <span className="min-w-0 flex-1"><b className="block truncate">{x.reward.title}</b><span className="text-xs text-ink-soft">{x.reward.partner_name}</span></span>
                <span className="mono font-bold">{x.code}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-xl font-extrabold">{t("History")}</h2>
          <ul className="card-flat divide-y divide-ink/10">
            {w.history.map((tx, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                <span className="min-w-0">
                  {tx.quest_id ? <Link to={`/quests/${tx.quest_id}`} className="hover:underline">{t(tx.reason)}</Link> : t(tx.reason)}
                  <span className="block text-xs text-ink-soft">{shortDate(tx.created_at)}</span>
                </span>
                <span className={`mono shrink-0 font-bold ${tx.amount < 0 ? "text-[#b91c1c]" : ""}`}>
                  {tx.amount > 0 ? "+" : ""}{tx.amount} {tx.currency === "XP" ? "XP" : "🪙"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">{t("Every point comes from a confirmed contribution · max {n} XP a day.", { n: w.daily_xp_cap })}</p>
        </div>
      </section>

      <Modal open={ticket !== null} onClose={() => setTicket(null)} title={t("Your coupon")}>
        {ticket && (
          <div className="coupon p-6 text-center">
            <div className="text-5xl">{ticket.reward.emoji}</div>
            <div className="mt-2 font-display text-2xl font-extrabold">{ticket.reward.title}</div>
            <div className="text-sm font-bold">{ticket.reward.partner_name}</div>
            <div className="mono my-4 rounded-xl border-2 border-ink bg-sun py-3 text-3xl font-bold tracking-widest">{ticket.code}</div>
            <p className="text-xs text-ink-soft">{ticket.reward.conditions}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
