import type { Color } from "../types";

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
  housing: { label: "Housing", emoji: "🏠", color: "sun", blurb: "a place to live" },
  administration: { label: "Paperwork", emoji: "📄", color: "sky", blurb: "visa, CAF, bank…" },
  orientation: { label: "Orientation", emoji: "🧭", color: "lilac", blurb: "schools & programmes" },
  internship: { label: "Internship", emoji: "💼", color: "mint", blurb: "finding a placement" },
  student_life: { label: "Student life", emoji: "🎉", color: "pink", blurb: "friends & associations" },
};

export const QUESTION_CATEGORIES: Record<string, { label: string; emoji: string; color: Color }> = {
  housing: { label: "Housing", emoji: "🏠", color: "sun" },
  administration: { label: "Administration", emoji: "📄", color: "sky" },
  academic: { label: "Academic", emoji: "🎓", color: "lilac" },
  internship: { label: "Internship", emoji: "💼", color: "mint" },
  student_life: { label: "Student life", emoji: "🎉", color: "pink" },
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

export const SCHOOL_TYPES: Record<string, string> = {
  university: "University",
  engineering_school: "Engineering school",
  business_school: "Business school",
  grande_ecole: "Grande école",
};

export const STATUS_LABEL = {
  housing_status: { looking: "Looking for housing", found: "Housing sorted", not_needed: "No housing needed" },
  arrival_stage: { before_arrival: "Before arrival", just_arrived: "Just arrived", settled: "Settled in" },
  internship_status: { looking: "Looking for an internship", found: "Internship found", not_looking: "Not looking" },
} as const;

export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso + (iso.endsWith("Z") ? "" : "Z")).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  const days = Math.floor(diff / 86400);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? "s" : ""} ago`;
}
