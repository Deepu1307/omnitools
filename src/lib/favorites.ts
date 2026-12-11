'use client';

import { TOOLS } from '@/types/tools';

export const FAVORITES_STORAGE_KEY = 'omnitools_favorites';
export const FAVORITES_EVENT = 'localkit-favorites-updated';

/** Resolve a tool slug or id to its canonical TOOLS.id stored in omnitools_favorites. */
export function resolveToolId(slugOrId: string): string {
  const match = TOOLS.find((t) => t.id === slugOrId || t.slug === slugOrId);
  return match ? match.id : slugOrId;
}

export function readFavoriteIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteId(slugOrId: string): { nextIds: string[]; isNowPinned: boolean } {
  const id = resolveToolId(slugOrId);
  const current = readFavoriteIds();
  const exists = current.includes(id);
  const nextIds = exists ? current.filter((x) => x !== id) : [...current, id];
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(nextIds));
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  } catch {}
  return { nextIds, isNowPinned: !exists };
}

export function clearAllFavorites(): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  } catch {}
}
