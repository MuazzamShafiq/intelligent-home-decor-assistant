/**
 * Core data model. All lengths are in metres, angles in radians.
 *
 * Coordinate system: the floor is the X/Z plane seen from above, Y is up.
 * A 2D point {x, z} is a position on the floor.
 */

export interface Vec2 {
  x: number;
  z: number;
}

export type OpeningKind = 'door' | 'window';

/** [Doors and windows] A wall index and offset locate an opening even when the whole room moves. */
export interface Opening {
  id: string;
  kind: OpeningKind;
  /** Index of the wall: wall i runs from polygon[i] to polygon[i + 1]. */
  wallIndex: number;
  /** Distance from the wall's start corner to the opening's near edge. */
  offset: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor (0 for doors). */
  sill: number;
}

// [Room geometry] Floor vertices define wall order. Height turns the footprint into a 3D enclosure.
export interface Room {
  /**
   * Floor outline. Stored with positive signed area in (x, z), so the room's
   * inside is on the left of each wall (see geometry.ts, `ensureOrientation`).
   */
  polygon: Vec2[];
  height: number;
  openings: Opening[];
}

export type Category =
  | 'sofa'
  | 'chair'
  | 'bed'
  | 'vanity'
  | 'lamp'
  | 'wardrobe'
  | 'table'
  | 'dining'
  | 'diwan'
  | 'tv-unit'
  | 'rug'
  | 'side-table';

export type Style = 'modern' | 'traditional' | 'carved' | 'minimal';

export type FinishKind = 'wood' | 'fabric' | 'paint' | 'stone';

export interface Finish {
  id: string;
  kind: FinishKind;
  name: string;
  nameUr: string;
  /** sRGB hex colour, e.g. "#7a4b2a". */
  color: string;
  roughness: number;
}

// [Furniture catalog] This reusable definition supplies dimensions for every copy of a model.
export interface CatalogEntry {
  profile?: 'slat' | 'panel' | 'arch';
  id: string;
  name: string;
  nameUr: string;
  category: Category;
  style: Style;
  /** Size of the piece when rotation = 0: width along X, depth along Z, height along Y. */
  width: number;
  depth: number;
  height: number;
  /** Main material (frame/body). */
  finishes: string[];
  defaultFinish: string;
  /** Secondary material (cushions/mattress), if the piece has one. */
  fabrics?: string[];
  defaultFabric?: string;
  /** Rugs and similar flat items can sit under other furniture. */
  flat?: boolean;
}

/** One piece of furniture placed in the room. Its "front" faces +Z when rotation = 0. */
export interface PlacedItem {
  id: string;
  catalogId: string;
  /** Centre of the footprint on the floor. */
  x: number;
  z: number;
  /** Rotation around the vertical axis. */
  rotation: number;
  finish: string;
  fabric?: string;
}

// [Project data] Project is the saved unit passed between the editor, storage, sharing and rendering.
export interface Project {
  id: string;
  name: string;
  room: Room;
  items: PlacedItem[];
  wallPaint: string;
  floorFinish: string;
  createdAt: number;
  updatedAt: number;
  /** Set once the project has been shared through the backend. */
  cloud?: { id: string; shareToken: string; shareEnabled: boolean };
}

/**
 * [Pinned comments] A 3D point anchors feedback in the scene, with an optional item ID for furniture-specific
 * notes.
 */
export interface PinComment {
  id: string;
  author: string;
  text: string;
  point: { x: number; y: number; z: number };
  itemId: string | null;
  createdAt: number;
}

export type IssueSeverity = 'error' | 'warning';

export type IssueCode = 'overlap' | 'outside-room' | 'blocks-door' | 'blocks-window' | 'narrow-walkway';

// [Collision detection] Structured issues let the interface highlight affected pieces and translate the
// explanation.
export interface Issue {
  severity: IssueSeverity;
  code: IssueCode;
  itemId: string;
  /** The other item involved, if any. */
  otherId?: string;
  openingId?: string;
  /** For walkway warnings: the measured gap in metres. */
  gap?: number;
}
