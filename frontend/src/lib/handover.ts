import type { Color, HandoverItem, ItemKind } from "../types";

export const ITEM_KIND: Record<ItemKind, { label: string; emoji: string; color: Color }> = {
  room: { label: "Room", emoji: "🏠", color: "sun" },
  furniture: { label: "Furniture", emoji: "🪑", color: "lilac" },
  bike: { label: "Bike", emoji: "🚲", color: "mint" },
  kitchen: { label: "Kitchen", emoji: "🍳", color: "tomato" },
  books: { label: "Books", emoji: "📚", color: "sky" },
  tips: { label: "Tips", emoji: "📒", color: "sun" },
  contacts: { label: "Contacts", emoji: "🤝", color: "pink" },
  other: { label: "Other", emoji: "📦", color: "sky" },
};
export const ITEM_KINDS = Object.keys(ITEM_KIND) as ItemKind[];

export function priceText(item: Pick<HandoverItem, "price" | "price_unit">): string {
  if (item.price === null || item.price === 0) return "free";
  return `${item.price} €${item.price_unit === "month" ? "/month" : ""}`;
}

export function dayText(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** "in 42 days", "tomorrow", "today", "3 days ago" */
export function fromNow(iso: string): string {
  const days = Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 0) return `in ${days} days`;
  return `${-days} day${days === -1 ? "" : "s"} ago`;
}
