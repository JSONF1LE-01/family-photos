/** Shapes the server sends to the browser. */
export type Photo = {
  id: string;
  title: string;
  album: string | null;
  width: number;
  height: number;
  bytes: number;
  mime: "image/jpeg" | "image/png";
  fileName: string;
  takenAt: string | null;
  uploadedByName: string | null;
};

export type BoardSummary = {
  slug: string;
  name: string;
  description: string;
  visibility: "public" | "private";
  createdByName: string;
  photoCount: number;
  covers: Photo[];
};

export type SaveTarget = { slug: string; name: string; visibility: "public" | "private"; hasAll: boolean };

export const img = {
  thumb: (id: string) => `/api/photos/${id}/thumb`,
  web: (id: string) => `/api/photos/${id}/web`,
  download: (id: string) => `/api/photos/${id}/download`,
};

export const formatBytes = (n: number) =>
  n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/** One photo in the home feed, with the public board it came from when it's not in the main gallery. */
export type FeedPhoto = { photo: Photo; board: { slug: string; name: string } | null; inGallery: boolean };
export type FeedItem = { kind: "photo"; item: FeedPhoto } | { kind: "board"; board: BoardSummary };
