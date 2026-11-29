import { LIMITS } from "@/lib/types";

export function cleanPersonName(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed || trimmed.length > LIMITS.personName || !/\S/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function cleanDishName(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed || trimmed.length > LIMITS.dishName || !/\S/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function cleanDescription(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (trimmed.length > LIMITS.description) return null;
  return trimmed;
}

export function personName(
  profiles: ReadonlyMap<string, string>,
  uid: string,
  fallback: string,
): string {
  return profiles.get(uid) || fallback;
}
