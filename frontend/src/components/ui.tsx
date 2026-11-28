import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { t } from "../lib/i18n";
import { Link } from "react-router-dom";
import { COLOR_BG } from "../lib/meta";
import type { Color, ProfileCard } from "../types";

/* ---------------------------------------------------------------- Avatar */
export function Avatar({
  profile,
  size = "md",
}: {
  profile: Pick<ProfileCard, "avatar_emoji" | "avatar_color" | "full_name">;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = { sm: "w-8 h-8 text-base", md: "w-11 h-11 text-xl", lg: "w-16 h-16 text-3xl", xl: "w-24 h-24 text-5xl" };
  return (
    <span
      title={profile.full_name}
      className={`${sizes[size]} ${COLOR_BG[profile.avatar_color] ?? "bg-sun"} inline-grid shrink-0 place-items-center rounded-full border-2 border-ink shadow-pop-sm select-none`}
    >
      {profile.avatar_emoji}
    </span>
  );
}

export function PersonLine({ profile, sub, link = true }: { profile: ProfileCard; sub?: ReactNode; link?: boolean }) {
  const inner = (
    <>
      <Avatar profile={profile} size="sm" />
      <span className="min-w-0">
        <span className="block truncate font-bold group-hover:underline">{profile.full_name}</span>
        {sub && <span className="block truncate text-xs text-ink-soft">{sub}</span>}
      </span>
    </>
  );
  const cls = "group flex min-w-0 items-center gap-3";
  return link ? (
    <Link to={`/profile/${profile.id}`} className={cls}>
      {inner}
    </Link>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

/* ---------------------------------------------------------------- Chip */
export function Chip({ children, color, className = "" }: { children: ReactNode; color?: Color; className?: string }) {
  return <span className={`chip ${color ? COLOR_BG[color] : ""} ${className}`}>{children}</span>;
}

/* ---------------------------------------------------------------- Progress ring */
export function ProgressRing({ percent, size = 120, label }: { percent: number; size?: number; label?: string }) {
  const stroke = size < 120 ? 8 : 12; // thinner band on small rings leaves room for "100%"
  const outline = stroke + 4; // the ink border is wider than the coloured band
  const r = (size - outline) / 2 - 1; // keep the whole border inside the SVG box
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        <circle cx={size / 2} cy={size / 2} r={r} fill="#fff" stroke="var(--color-ink)" strokeWidth={outline} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-paper-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-mint)"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(.2,.9,.3,1.2)" }}
        />
      </svg>
      <div className="absolute text-center leading-none">
        {/* scale with the ring so "100%" always fits inside the inner circle */}
        <div className="font-display font-extrabold" style={{ fontSize: Math.round(size * 0.18) }}>{percent}%</div>
        {label && <div className="mt-1 text-[11px] font-bold text-ink-soft">{label}</div>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Score sticker */
export function ScoreSticker({ percent }: { percent: number }) {
  const color = percent >= 80 ? "bg-mint" : percent >= 55 ? "bg-sun" : "bg-paper-2";
  return (
    <span
      className={`${color} mono shrink-0 rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-bold`}
      title={t("Illustrative relevance score — not a probability")}
    >
      {percent}%
    </span>
  );
}

/* ---------------------------------------------------------------- States */
export function Loading({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-ink-soft">
      <span className="inline-block animate-spin text-2xl">🌀</span>
      <span className="hand text-2xl">{label ?? t("Loading…")}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card-flat flex flex-wrap items-center gap-3 bg-tomato-soft p-4">
      <span className="text-2xl">😬</span>
      <span className="flex-1 font-medium">{message}</span>
      {onRetry && (
        <button className="btn btn-sm" onClick={onRetry}>
          {t("Try again")}
        </button>
      )}
    </div>
  );
}

export function Empty({ emoji = "🌱", title, children }: { emoji?: string; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-ink/40 p-8 text-center">
      <div className="text-4xl">{emoji}</div>
      <div className="mt-2 font-display text-lg font-bold">{title}</div>
      {children && <div className="mt-1 text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  children,
  emoji,
  action,
}: {
  kicker?: string;
  title: ReactNode;
  children?: ReactNode;
  emoji?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {kicker && <div className="kicker mb-1.5 text-tomato">{kicker}</div>}
        <h1 className="flex items-center gap-3 text-3xl font-extrabold sm:text-4xl">
          {emoji && <span>{emoji}</span>}
          <span>{title}</span>
        </h1>
        {children && <p className="mt-2 text-base text-ink-soft sm:text-lg">{children}</p>}
      </div>
      {action}
    </header>
  );
}

/* ---------------------------------------------------------------- Modal */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] grid place-items-center bg-ink/40 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card animate-pop-in w-full max-w-lg p-6"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl font-extrabold">{title}</h2>
          <button className="btn btn-sm" onClick={onClose} aria-label={t("Close")}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Toasts */
interface ToastItem {
  id: number;
  text: string;
  emoji: string;
}
const ToastContext = createContext<(text: string, emoji?: string) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((text: string, emoji = "✨") => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, text, emoji }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-24 left-1/2 z-[1100] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
        {items.map((t) => (
          <div key={t.id} className="card animate-pop-in flex items-center gap-2 bg-sun px-4 py-2 font-bold">
            <span>{t.emoji}</span>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
