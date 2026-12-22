import { findEntry } from './catalog';
import { convexDistance, convexOverlap, footprint, openingZone, pointInPolygon } from './geometry';
import type { CatalogEntry, Category, Issue, PlacedItem, Room } from './types';

/** Minimum comfortable walking gap between large pieces (from the proposal: about 90 cm). */
export const WALKWAY_MIN = 0.9;
/** Gaps smaller than this are treated as "pushed together on purpose", not a walkway. */
export const TOUCH_GAP = 0.05;
/** Overlaps shallower than this (5 mm) are ignored so flush pieces don't flicker red. */
const OVERLAP_TOL = 0.005;

/** Pieces big enough that the space between them is a walking route. */
const LARGE: Category[] = ['sofa', 'bed', 'wardrobe', 'dining', 'diwan', 'tv-unit'];

export interface Placed {
  item: PlacedItem;
  entry: CatalogEntry;
  corners: ReturnType<typeof footprint>;
}

// [Collision detection] Resolve each catalog size and rotate its footprint once for reuse across checks.
export function resolveItems(items: PlacedItem[]): Placed[] {
  const out: Placed[] = [];
  for (const item of items) {
    const entry = findEntry(item.catalogId);
    if (entry) out.push({ item, entry, corners: footprint(item, entry) });
  }
  return out;
}

/**
 * [Collision detection] Both manual edits and automatic suggestions use these rules. Flat pieces such as rugs
 * only need to fit inside the room.
 */
export function issuesFor(room: Room, target: Placed, others: Placed[]): Issue[] {
  const issues: Issue[] = [];
  const { item, entry, corners } = target;
  if (entry.flat) {
    if (!corners.every((c) => pointInPolygon(c, room.polygon, 0.01))) {
      issues.push({ severity: 'error', code: 'outside-room', itemId: item.id });
    }
    return issues;
  }

  if (!corners.every((c) => pointInPolygon(c, room.polygon))) {
    issues.push({ severity: 'error', code: 'outside-room', itemId: item.id });
  }

  // [Doors and windows] Reserve floor space for a door swing. A window matters only if the piece reaches above
  // its sill.
  for (const o of room.openings) {
    if (o.kind === 'door') {
      // The door leaf sweeps a square as deep as the door is wide.
      const zone = openingZone(room, o, o.width);
      if (convexOverlap(corners, zone) > OVERLAP_TOL) {
        issues.push({ severity: 'error', code: 'blocks-door', itemId: item.id, openingId: o.id });
      }
    } else if (entry.height > o.sill + 0.05) {
      const zone = openingZone(room, o, 0.3);
      if (convexOverlap(corners, zone) > OVERLAP_TOL) {
        issues.push({ severity: 'warning', code: 'blocks-window', itemId: item.id, openingId: o.id });
      }
    }
  }

  for (const other of others) {
    if (other.item.id === item.id || other.entry.flat) continue;
    if (convexOverlap(corners, other.corners) > OVERLAP_TOL) {
      issues.push({ severity: 'error', code: 'overlap', itemId: item.id, otherId: other.item.id });
      continue;
    }
    // [Walkway clearance] Flag narrow gaps between large pieces, excluding pairs close enough to count as
    // touching.
    if (LARGE.includes(entry.category) && LARGE.includes(other.entry.category)) {
      const gap = convexDistance(corners, other.corners);
      if (gap > TOUCH_GAP && gap < WALKWAY_MIN) {
        issues.push({ severity: 'warning', code: 'narrow-walkway', itemId: item.id, otherId: other.item.id, gap });
      }
    }
  }
  return issues;
}

/** [Collision detection] Check each piece as a target so both sides of a conflict can be highlighted. */
export function findIssues(room: Room, items: PlacedItem[]): Issue[] {
  const placed = resolveItems(items);
  return placed.flatMap((p) => issuesFor(room, p, placed));
}

export type ItemStatus = 'ok' | 'warning' | 'error';

// [Collision detection] Reduce multiple issues to one display state per item, with errors taking precedence.
export function statusByItem(issues: Issue[]): Map<string, ItemStatus> {
  const m = new Map<string, ItemStatus>();
  for (const i of issues) {
    if (i.severity === 'error') m.set(i.itemId, 'error');
    else if (m.get(i.itemId) !== 'error') m.set(i.itemId, 'warning');
  }
  return m;
}
