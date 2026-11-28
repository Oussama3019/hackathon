import { useEffect, useState } from "react";
import { t } from "../../lib/i18n";
import type { Earned } from "../../types";

/** Call after an action that may pay rewards: shows the stamp and refreshes the wallet pill. */
export function celebrate(earned: Earned[] | undefined | null) {
  window.dispatchEvent(new Event("gs:wallet"));
  const real = (earned ?? []).filter((e) => e && (e.xp > 0 || e.coins > 0));
  if (real.length) window.dispatchEvent(new CustomEvent("gs:reward", { detail: real }));
}

export default function RewardBurst() {
  const [items, setItems] = useState<Earned[] | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    const onReward = (e: Event) => {
      setItems((e as CustomEvent<Earned[]>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setItems(null), 3200);
    };
    window.addEventListener("gs:reward", onReward);
    return () => {
      window.removeEventListener("gs:reward", onReward);
      window.clearTimeout(timer);
    };
  }, []);

  if (!items) return null;
  const xp = items.reduce((s, x) => s + x.xp, 0);
  const coins = items.reduce((s, x) => s + x.coins, 0);
  return (
    <div className="pointer-events-none fixed inset-0 z-[1200] grid place-items-center bg-ink/10" role="status">
      <div className="animate-stamp rounded-3xl border-4 border-ink bg-sun px-10 py-7 text-center shadow-pop-lg">
        <div className="kicker">{t("reward confirmed")}</div>
        <div className="mt-1 font-display text-5xl font-extrabold">+{xp} XP</div>
        <div className="mono mt-1 text-2xl font-bold">+{coins} 🪙 Campus Coins</div>
        <div className="hand mt-2 text-2xl">{t(items[0].reason)}</div>
      </div>
    </div>
  );
}
