import type { Color, QuestCard, QuestCategory, QuestStatus } from "../types";
import { dateLocale, t } from "./i18n";

// Labels are getters: reading `.label` returns the text in the current language (see lib/i18n.tsx).

type CategoryMeta = { label: string; short: string; emoji: string; color: Color; pin: string; blurb: string; examples: string[] };

function category(label: string, short: string, emoji: string, color: Color, blurb: string, examples: string[]): CategoryMeta {
  return {
    get label() { return t(label); },
    get short() { return t(short); },
    emoji,
    color,
    pin: `bg-${color}`,
    get blurb() { return t(blurb); },
    get examples() { return examples.map((e) => t(e)); },
  };
}

export const CATEGORY_META: Record<QuestCategory, CategoryMeta> = {
  find_exchange: category("Find & Exchange", "Find", "🔑", "sun",
    "Find, offer or swap: rooms, flatmates, furniture, books, bikes.", ["Looking for a room", "Giving away a desk", "Selling a bike"]),
  social: category("Social & Hangouts", "Social", "☕", "pink",
    "Meet people: coffees, sport, games, exploring the city.", ["Coffee tomorrow?", "Badminton for beginners", "Board-game night"]),
  help_learn: category("Help & Learn", "Help", "🤝", "sky",
    "Ask for help or offer it: paperwork, moving, CVs, tutoring.", ["Review my CV", "Help me move", "Python tutoring"]),
  challenge: category("Collective Challenges", "Challenges", "🏆", "mint",
    "Many students, one shared goal: guides, events, tournaments.", ["Write the city guide", "Organise a welcome event"]),
};

export const CATEGORY_ORDER: QuestCategory[] = ["find_exchange", "social", "help_learn", "challenge"];

const kind = (label: string, emoji: string) => ({ get label() { return t(label); }, emoji });

export const KIND_META: Record<string, { label: string; emoji: string }> = {
  housing: kind("housing", "🏠"),
  roommate: kind("flatmates", "🛋️"),
  furniture: kind("furniture", "🪑"),
  books: kind("books", "📚"),
  bike: kind("bikes", "🚲"),
  services: kind("services", "🧰"),
  coffee: kind("coffee", "☕"),
  sport: kind("sport", "🏸"),
  games: kind("games", "🎲"),
  culture: kind("culture", "🎶"),
  explore: kind("explore", "🗺️"),
  study: kind("study", "📖"),
  paperwork: kind("paperwork", "📄"),
  moving: kind("moving", "📦"),
  cv: kind("CV & jobs", "💼"),
  tutoring: kind("tutoring", "🧑‍🏫"),
  studies: kind("studies", "🎓"),
  orientation: kind("orientation", "🧭"),
  guide: kind("guides", "📘"),
  event: kind("events", "🎪"),
  database: kind("databases", "🗃️"),
  tournament: kind("tournaments", "🏅"),
  other: kind("other", "✨"),
};

export const KINDS_BY_CATEGORY: Record<QuestCategory, string[]> = {
  find_exchange: ["housing", "roommate", "furniture", "books", "bike", "services", "other"],
  social: ["coffee", "sport", "games", "culture", "explore", "study", "other"],
  help_learn: ["paperwork", "moving", "cv", "tutoring", "studies", "orientation", "other"],
  challenge: ["guide", "event", "database", "tournament", "other"],
};

const status = (label: string, color: string, stamp?: string) => ({
  get label() { return t(label); },
  get stamp() { return stamp ? t(stamp) : undefined; },
  color,
});

export const STATUS_META: Record<QuestStatus, { label: string; stamp?: string; color: string }> = {
  OPEN: status("Open", "text-ink"),
  JOINED: status("People joined", "text-ink"),
  IN_PROGRESS: status("In progress", "text-ink"),
  AWAITING_CONFIRMATION: status("Waiting for confirmation", "text-[#c2410c]", "To confirm"),
  COMPLETED: status("Completed", "text-[#15803d]", "Done"),
  CANCELLED: status("Cancelled", "text-ink-soft", "Cancelled"),
  EXPIRED: status("Expired", "text-ink-soft", "Expired"),
  DISPUTED: status("In moderation", "text-[#b91c1c]", "Disputed"),
};

export function modeLabel(q: Pick<QuestCard, "mode" | "category">): string {
  if (q.category === "social") return t("activity");
  if (q.category === "challenge") return t("challenge");
  return q.mode === "offer" ? t("offer") : t("request");
}

export function priceLabel(q: Pick<QuestCard, "price" | "mode">): string | null {
  if (q.price === null || q.price === undefined) return null;
  if (q.price === 0) return t("free");
  return q.mode === "request" ? t("budget {price} €", { price: q.price }) : `${q.price} €`;
}

export function whenLabel(q: Pick<QuestCard, "start_at" | "deadline">): string | null {
  if (q.start_at) {
    const d = new Date(q.start_at);
    return d.toLocaleString(dateLocale(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  if (q.deadline) return t("before {date}", { date: new Date(q.deadline).toLocaleDateString(dateLocale(), { day: "numeric", month: "short" }) });
  return null;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
}
