import type { Color } from "../types";
import { plural, t } from "./i18n";

// Labels are getters: reading `.label` returns the text in the current language (see lib/i18n.tsx).
const need = (label: string, emoji: string, color: Color, blurb: string) => ({
  get label() { return t(label); }, emoji, color, get blurb() { return t(blurb); },
});
const cat = (label: string, emoji: string, color: Color) => ({ get label() { return t(label); }, emoji, color });
/** an object whose every value is translated when read */
function translated<T extends Record<string, string>>(labels: T): T {
  const out = {} as T;
  for (const key of Object.keys(labels)) Object.defineProperty(out, key, { get: () => t(labels[key]), enumerable: true });
  return out;
}

export const COLOR_BG: Record<Color, string> = {
  sun: "bg-sun",
  tomato: "bg-tomato",
  mint: "bg-mint",
  lilac: "bg-lilac",
  sky: "bg-sky",
  pink: "bg-pink",
};

export const COLOR_SOFT: Record<Color, string> = {
  sun: "bg-sun-soft",
  tomato: "bg-tomato-soft",
  mint: "bg-mint-soft",
  lilac: "bg-lilac-soft",
  sky: "bg-sky-soft",
  pink: "bg-pink-soft",
};

export const NEED_META: Record<string, { label: string; emoji: string; color: Color; blurb: string }> = {
  housing: need("Housing", "🏠", "sun", "a place to live"),
  administration: need("Paperwork", "📄", "sky", "visa, CAF, bank…"),
  orientation: need("Orientation", "🧭", "lilac", "schools & programmes"),
  internship: need("Internship", "💼", "mint", "finding a placement"),
  student_life: need("Student life", "🎉", "pink", "friends & associations"),
};

export const QUESTION_CATEGORIES: Record<string, { label: string; emoji: string; color: Color }> = {
  housing: cat("Housing", "🏠", "sun"),
  administration: cat("Administration", "📄", "sky"),
  academic: cat("Academic", "🎓", "lilac"),
  internship: cat("Internship", "💼", "mint"),
  student_life: cat("Student life", "🎉", "pink"),
};

export const TASK_CATEGORY_COLOR: Record<string, Color> = {
  Academic: "lilac",
  Housing: "sun",
  Administration: "sky",
  Healthcare: "mint",
  Money: "pink",
  Integration: "pink",
  City: "mint",
  Career: "tomato",
  Orientation: "lilac",
};

export const SCHOOL_TYPES: Record<string, string> = translated({
  university: "University",
  engineering_school: "Engineering school",
  business_school: "Business school",
  grande_ecole: "Grande école",
});

export const STATUS_LABEL = {
  housing_status: translated({ looking: "Looking for housing", found: "Housing sorted", not_needed: "No housing needed" }),
  arrival_stage: translated({ before_arrival: "Before arrival", just_arrived: "Just arrived", settled: "Settled in" }),
  internship_status: translated({ looking: "Looking for an internship", found: "Internship found", not_looking: "Not looking" }),
};

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso + (iso.endsWith("Z") ? "" : "Z")).getTime()) / 1000;
  if (diff < 60) return t("just now");
  if (diff < 3600) return t("{n} min ago", { n: Math.floor(diff / 60) });
  if (diff < 86400) return t("{n} h ago", { n: Math.floor(diff / 3600) });
  const days = Math.floor(diff / 86400);
  if (days < 30) return plural(days, "{n} day ago", "{n} days ago");
  return plural(Math.floor(days / 30), "{n} month ago", "{n} months ago");
}
