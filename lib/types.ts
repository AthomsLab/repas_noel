export const CATEGORIES = [
  {
    id: "entree",
    label: "Entrée",
    hint: "On fait semblant d’être raisonnables.",
    emoji: "🥗",
  },
  {
    id: "plat",
    label: "Plat",
    hint: "Là où les familles se déchirent.",
    emoji: "🦃",
  },
  {
    id: "dessert",
    label: "Dessert",
    hint: "La seule raison d’être venu.",
    emoji: "🍪",
  },
  {
    id: "autre",
    label: "Autre",
    hint: "Fromage, digestif, et les expériences de tonton.",
    emoji: "🧀",
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type VoteChoice = "yes" | "no";

export type Dish = {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  authorId: string;
  authorName: string;
  createdAtMs: number;
  yesCount: number;
  noCount: number;
  voteCount: number;
  hasReceivedVote: boolean;
};

export type Vote = {
  id: string;
  dishId: string;
  voterId: string;
  choice: VoteChoice;
  voterName: string;
  updatedAtMs: number;
};

export type Profile = {
  id: string;
  displayName: string;
};

export type ActionResult = { ok: true } | { ok: false; message: string };

export type SaveNameResult =
  | { ok: true; name: string }
  | { ok: false; message: string };

export const LIMITS = {
  personName: 40,
  dishName: 80,
  description: 200,
} as const;

export function categoryById(id: CategoryId) {
  return CATEGORIES.find((item) => item.id === id) ?? CATEGORIES[0];
}

export function isCategoryId(value: unknown): value is CategoryId {
  return CATEGORIES.some((item) => item.id === value);
}
