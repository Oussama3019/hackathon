import type { Color, QuestCard, QuestCategory, QuestStatus } from "../types";

export const CATEGORY_META: Record<
  QuestCategory,
  { label: string; short: string; emoji: string; color: Color; pin: string; blurb: string; examples: string[] }
> = {
  find_exchange: {
    label: "Find & Exchange",
    short: "Find",
    emoji: "🔑",
    color: "sun",
    pin: "bg-sun",
    blurb: "Find, offer or swap: rooms, flatmates, furniture, books, bikes.",
    examples: ["Looking for a room", "Giving away a desk", "Selling a bike"],
  },
  social: {
    label: "Social & Hangouts",
    short: "Social",
    emoji: "☕",
    color: "pink",
    pin: "bg-pink",
    blurb: "Meet people: coffees, sport, games, exploring the city.",
    examples: ["Coffee tomorrow?", "Badminton for beginners", "Board-game night"],
  },
  help_learn: {
    label: "Help & Learn",
    short: "Help",
    emoji: "🤝",
    color: "sky",
    pin: "bg-sky",
    blurb: "Ask for help or offer it: paperwork, moving, CVs, tutoring.",
    examples: ["Review my CV", "Help me move", "Python tutoring"],
  },
  challenge: {
    label: "Collective Challenges",
    short: "Challenges",
    emoji: "🏆",
    color: "mint",
    pin: "bg-mint",
    blurb: "Many students, one shared goal: guides, events, tournaments.",
    examples: ["Write the city guide", "Organise a welcome event"],
  },
};

export const CATEGORY_ORDER: QuestCategory[] = ["find_exchange", "social", "help_learn", "challenge"];

export const KIND_META: Record<string, { label: string; emoji: string }> = {
  housing: { label: "housing", emoji: "🏠" },
  roommate: { label: "flatmates", emoji: "🛋️" },
  furniture: { label: "furniture", emoji: "🪑" },
  books: { label: "books", emoji: "📚" },
  bike: { label: "bikes", emoji: "🚲" },
  services: { label: "services", emoji: "🧰" },
  coffee: { label: "coffee", emoji: "☕" },
  sport: { label: "sport", emoji: "🏸" },
  games: { label: "games", emoji: "🎲" },
  culture: { label: "culture", emoji: "🎶" },
  explore: { label: "explore", emoji: "🗺️" },
  study: { label: "study", emoji: "📖" },
  paperwork: { label: "paperwork", emoji: "📄" },
  moving: { label: "moving", emoji: "📦" },
  cv: { label: "CV & jobs", emoji: "💼" },
  tutoring: { label: "tutoring", emoji: "🧑‍🏫" },
  studies: { label: "studies", emoji: "🎓" },
  orientation: { label: "orientation", emoji: "🧭" },
  guide: { label: "guides", emoji: "📘" },
  event: { label: "events", emoji: "🎪" },
  database: { label: "databases", emoji: "🗃️" },
  tournament: { label: "tournaments", emoji: "🏅" },
  other: { label: "other", emoji: "✨" },
};

export const KINDS_BY_CATEGORY: Record<QuestCategory, string[]> = {
  find_exchange: ["housing", "roommate", "furniture", "books", "bike", "services", "other"],
  social: ["coffee", "sport", "games", "culture", "explore", "study", "other"],
  help_learn: ["paperwork", "moving", "cv", "tutoring", "studies", "orientation", "other"],
  challenge: ["guide", "event", "database", "tournament", "other"],
};

export const STATUS_META: Record<QuestStatus, { label: string; stamp?: string; color: string }> = {
  OPEN: { label: "Open", color: "text-ink" },
  JOINED: { label: "People joined", color: "text-ink" },
  IN_PROGRESS: { label: "In progress", color: "text-ink" },
  AWAITING_CONFIRMATION: { label: "Waiting for confirmation", stamp: "To confirm", color: "text-[#c2410c]" },
  COMPLETED: { label: "Completed", stamp: "Done", color: "text-[#15803d]" },
  CANCELLED: { label: "Cancelled", stamp: "Cancelled", color: "text-ink-soft" },
  EXPIRED: { label: "Expired", stamp: "Expired", color: "text-ink-soft" },
  DISPUTED: { label: "In moderation", stamp: "Disputed", color: "text-[#b91c1c]" },
};

export function modeLabel(q: Pick<QuestCard, "mode" | "category">): string {
  if (q.category === "social") return "activity";
  if (q.category === "challenge") return "challenge";
  return q.mode === "offer" ? "offer" : "request";
}

export function priceLabel(q: Pick<QuestCard, "price" | "mode">): string | null {
  if (q.price === null || q.price === undefined) return null;
  if (q.price === 0) return "free";
  return q.mode === "request" ? `budget ${q.price} €` : `${q.price} €`;
}

export function whenLabel(q: Pick<QuestCard, "start_at" | "deadline">): string | null {
  if (q.start_at) {
    const d = new Date(q.start_at);
    return d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  if (q.deadline) return `before ${new Date(q.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
  return null;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
