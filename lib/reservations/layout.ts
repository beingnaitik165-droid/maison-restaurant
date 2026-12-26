import { photos, type Photo } from "@/lib/photos";

/**
 * The restaurant, measured in centimetres: 1600 wide, 1000 deep.
 * Table numbers, areas and seats must match restaurant_tables in the database.
 */
export const PLAN = { width: 1600, height: 1000 } as const;

export type AreaId = "window" | "main" | "romantic" | "family" | "private" | "bar";

export type Area = {
  name: string;
  description: string;
  privacy: "Open" | "Quiet" | "Secluded" | "Private room";
  views: [Photo, Photo, Photo];
};

export const VIEW_LABELS = ["The room", "The table", "The mood"] as const;

export const AREAS: Record<AreaId, Area> = {
  window: {
    name: "Window side",
    description: "Along the tall front windows, with the street lights just beyond the glass.",
    privacy: "Quiet",
    views: [photos.windowRoom, photos.windowTable, photos.windowMood],
  },
  main: {
    name: "Main dining room",
    description: "The heart of the house, under the chandeliers and close to everything.",
    privacy: "Open",
    views: [photos.mainRoom, photos.mainTable, photos.mainMood],
  },
  romantic: {
    name: "The Alcoves",
    description: "Curved velvet seats for two, set apart in the softest light in the room.",
    privacy: "Secluded",
    views: [photos.romanticRoom, photos.romanticTable, photos.candles],
  },
  family: {
    name: "Family tables",
    description: "Generous tables with space to pass plates and stay for one more course.",
    privacy: "Open",
    views: [photos.familyRoom, photos.familyTable, photos.familyMood],
  },
  private: {
    name: "Private dining room",
    description: "Your own room behind closed doors, with one long table.",
    privacy: "Private room",
    views: [photos.privateRoom, photos.privateTable10, photos.privateMood],
  },
  bar: {
    name: "The Bar",
    description: "High tables beside the marble bar, made for a drink before or instead of dinner.",
    privacy: "Open",
    views: [photos.barRoom, photos.barTable, photos.barMood],
  },
};

export type DiningTable = {
  id: string;
  area: AreaId;
  seats: number;
  minGuests: number;
  /** Centre of the table. */
  x: number;
  y: number;
  shape: "round" | "rect";
  /** Diameter, or length and depth for rectangular tables. */
  size: [number, number];
  /** Degrees. Turns the table and its seats. */
  turn?: number;
  /** A curved banquette instead of chairs. */
  booth?: boolean;
  windowView?: boolean;
};

const round = (id: string, area: AreaId, seats: number, minGuests: number, x: number, y: number, size: number, extra: Partial<DiningTable> = {}): DiningTable => ({
  id, area, seats, minGuests, x, y, shape: "round", size: [size, size], ...extra,
});
const rect = (id: string, area: AreaId, seats: number, minGuests: number, x: number, y: number, size: [number, number], extra: Partial<DiningTable> = {}): DiningTable => ({
  id, area, seats, minGuests, x, y, shape: "rect", size, ...extra,
});

export const TABLES: DiningTable[] = [
  rect("T01", "window", 2, 1, 500, 128, [70, 70], { turn: 90, windowView: true }),
  rect("T02", "window", 2, 1, 640, 128, [70, 70], { turn: 90, windowView: true }),
  rect("T03", "window", 4, 2, 790, 134, [116, 76], { windowView: true }),
  rect("T04", "window", 2, 1, 940, 128, [70, 70], { turn: 90, windowView: true }),
  rect("T05", "window", 2, 1, 1070, 128, [70, 70], { turn: 90, windowView: true }),
  round("T06", "main", 4, 2, 505, 345, 92, { turn: 45 }),
  round("T07", "main", 4, 2, 690, 345, 92, { turn: 45 }),
  round("T08", "main", 4, 2, 870, 345, 92, { turn: 45 }),
  round("T09", "main", 4, 2, 1055, 345, 92, { turn: 45 }),
  round("T10", "main", 4, 2, 560, 535, 92, { turn: 45 }),
  round("T11", "main", 6, 3, 780, 540, 124),
  round("T12", "main", 4, 2, 1000, 535, 92, { turn: 45 }),
  round("T13", "romantic", 2, 1, 1290, 145, 72, { booth: true, turn: 0 }),
  round("T14", "romantic", 2, 1, 1465, 145, 72, { booth: true, turn: 0 }),
  round("T15", "romantic", 2, 1, 1290, 345, 72, { booth: true, turn: 180 }),
  round("T16", "romantic", 2, 1, 1465, 345, 72, { booth: true, turn: 180 }),
  rect("T17", "family", 6, 3, 540, 830, [168, 82]),
  round("T18", "family", 8, 5, 780, 830, 150),
  rect("T19", "family", 6, 3, 1020, 830, [168, 82]),
  rect("T20", "private", 10, 6, 1385, 735, [290, 104], { turn: 90 }),
  round("T21", "bar", 2, 1, 318, 455, 58, { turn: 90 }),
  round("T22", "bar", 2, 1, 318, 610, 58, { turn: 90 }),
];

export const tableById = (id: string | null) => TABLES.find((table) => table.id === id) ?? null;

export const fitsParty = (table: DiningTable, guests: number) => guests <= table.seats && guests >= table.minGuests;
