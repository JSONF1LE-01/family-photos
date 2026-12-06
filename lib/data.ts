import raw from "./photos.json";

export type Photo = {
  id: string;
  file: string;
  src: string;
  width: number;
  height: number;
  bytes: number;
  title: string;
  album: string;
  takenAt: string;
};

export type Board = {
  slug: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  /** Prototype only. The real app stores an Argon2id hash on the server. */
  password?: string;
  createdBy: string;
  photoIds: string[];
};

// Sample albums so filtering has something to show. With your own photos,
// albums will come from folders or tags in the real app.
export const albums = ["Lake trip", "Grandma's 80th", "Winter at the cabin", "Back porch evenings"];

const sampleTitles = [
  "Morning on the lake", "Fog over the ridge", "Clear afternoon", "Last light, west shore",
  "Golden hour drive", "Valley haze", "Night swim", "Pink morning",
  "Low clouds", "Still water", "Sun going down", "Harvest field",
  "Dawn from the dock", "Snow line", "Blue hour", "Evening glow",
  "Quiet ridge", "Hills in October", "Mirror lake", "First frost",
  "Porch sunset", "Warm hills", "Cold morning", "Late summer",
];

export const photos: Photo[] = (raw as Omit<Photo, "src" | "album" | "takenAt">[]).map((p, i) => ({
  ...p,
  src: `/photos/${p.file}`,
  title: /^photo \d+$/.test(p.title) ? sampleTitles[i % sampleTitles.length] : p.title,
  album: albums[i % albums.length],
  takenAt: new Date(Date.UTC(2025, 11 - (i % 12), 1 + ((i * 7) % 27))).toISOString().slice(0, 10),
}));

export const photoById = (id: string) => photos.find((p) => p.id === id);

export const seedBoards: Board[] = [
  { slug: "for-the-fridge", name: "For the fridge", description: "Prints for Mom's kitchen.", visibility: "public", createdBy: "Ana", photoIds: ["1", "5", "9", "13", "21"] },
  { slug: "lake-favorites", name: "Lake favorites", description: "Best of the lake weekend.", visibility: "public", createdBy: "Luis", photoIds: ["1", "4", "10", "19", "7"] },
  { slug: "wallpapers", name: "Phone wallpapers", description: "", visibility: "public", createdBy: "Sofia", photoIds: ["2", "12", "17", "22"] },
  { slug: "anniversary-surprise", name: "Anniversary surprise", description: "Don't tell Dad.", visibility: "private", password: "summer2025", createdBy: "Ana", photoIds: ["3", "8", "11", "15", "23"] },
  { slug: "cousins-only", name: "Cousins only", description: "", visibility: "private", password: "summer2025", createdBy: "Marco", photoIds: ["6", "14", "18"] },
];

export const formatBytes = (n: number) =>
  n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
