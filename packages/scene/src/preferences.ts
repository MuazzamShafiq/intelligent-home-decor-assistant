import type { CatalogEntry } from './types';

/**
 * The proposal's "adaptive" intelligence: plain counting of what the user
 * keeps, removes and picks, stored on the phone. The user can turn it off
 * or reset it; nothing here leaves the device.
 */
export interface Preferences {
  enabled: boolean;
  styles: Record<string, number>;
  categories: Record<string, number>;
  finishes: Record<string, number>;
  /** Finished scans; after a few, scan tips get shorter (proposal §8b). */
  scans?: number;
  simple?: boolean;
  lite?: boolean;
  sound?: boolean;
  tools?: Record<string, number>;
  placements?: Record<string, { x: number; z: number; count: number }>;
}

// [Personalization] Learn a typical position per category. Limit the weight of older choices so new placements
// still matter.
export function learnPosition(p: Preferences, category: string, x: number, z: number): Preferences {
  if (!p.enabled) return p;
  const last = p.placements?.[category];
  const n = Math.min(5, last?.count ?? 0);
  const position = { x: ((last?.x ?? 0) * n + x) / (n + 1), z: ((last?.z ?? 0) * n + z) / (n + 1), count: n + 1 };
  return { ...p, placements: { ...p.placements, [category]: position } };
}

export const emptyPreferences = (): Preferences => ({ enabled: true, styles: {}, categories: {}, finishes: {}, scans: 0 });

/** [Scan guidance] After two scans, enabled learning lets the scanner show shorter instructions. */
export const isExperiencedScanner = (p: Preferences) => p.enabled && (p.scans ?? 0) >= 2;

export type PreferenceEvent =
  | { type: 'add'; entry: CatalogEntry }
  | { type: 'remove'; entry: CatalogEntry }
  | { type: 'finish'; finishId: string };

const bump = (rec: Record<string, number>, key: string, by: number) => ({
  ...rec,
  [key]: Math.max(0, (rec[key] ?? 0) + by),
});

// [Personalization] Track additions, removals and finishes locally. Removing a piece partly reverses the style
// preference.
export function recordPreference(prefs: Preferences, ev: PreferenceEvent): Preferences {
  if (!prefs.enabled) return prefs;
  switch (ev.type) {
    case 'add':
      return {
        ...prefs,
        styles: bump(prefs.styles, ev.entry.style, 1),
        categories: bump(prefs.categories, ev.entry.category, 1),
      };
    case 'remove':
      // Removing counts against the style, but less than adding counts for it.
      return { ...prefs, styles: bump(prefs.styles, ev.entry.style, -0.5) };
    case 'finish':
      return { ...prefs, finishes: bump(prefs.finishes, ev.finishId, 1) };
  }
}

/**
 * [Personalization] Weight style twice as much as category when sorting the catalog. Ties retain the original
 * order.
 */
export function rankCatalog(catalog: CatalogEntry[], prefs: Preferences): CatalogEntry[] {
  if (!prefs.enabled) return catalog;
  const score = (e: CatalogEntry) => (prefs.styles[e.style] ?? 0) * 2 + (prefs.categories[e.category] ?? 0);
  return catalog
    .map((e, i) => ({ e, i, s: score(e) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.e);
}

/** [Personalization] Reorder compatible swatches without changing which materials a piece supports. */
export function rankFinishes(ids: string[], prefs: Preferences): string[] {
  if (!prefs.enabled) return ids;
  return ids
    .map((id, i) => ({ id, i, s: prefs.finishes[id] ?? 0 }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.id);
}

// [Personalization] Clear learned choices while keeping display, sound and learning settings.
export function resetLearning(p: Preferences): Preferences {
  const { enabled, simple, lite, sound } = p;
  return { ...emptyPreferences(), enabled, simple, lite, sound };
}
