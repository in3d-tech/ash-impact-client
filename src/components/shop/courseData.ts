import type { Folder, Video } from "../../hooks/useLibrary";
import type { CartItem } from "../../hooks/useShop";

/* ------------------------------------------------------------------
 * MOCK DATA, shared by the shop (Explore) and the Statistics page so
 * both show the same rating etc. for a course.
 * Course titles are your real library videos, and the shop shows real Paddle
 * prices (see PricesContext). Every other number is fake:
 * it's generated from each course's id, so it stays the same between
 * reloads. TODO: replace `mockStatsFor` with data from the server.
 * ------------------------------------------------------------------ */

export type MonthPoint = { label: string; value: number };

export type CourseStats = {
  key: string;
  video: Video;
  title: string;
  folder: Folder | null;
  price: number;
  purchases: number;
  revenue: number;
  refunds: number;
  views: number;
  uniqueViewers: number;
  likes: number;
  inCarts: number;
  completionRate: number; // % of buyers who finished
  avgProgress: number; // %
  rating: number; // 1–5
  ratingCount: number;
  avgWatchMinutes: number;
  decisionAccuracy: number; // % of correct choices at the video's decision points
  lastPurchasedAt: string; // ISO date
  monthly: MonthPoint[]; // purchases, last 6 months
  lengthMinutes: number; // running time of the video
  decisionPoints: number; // number of choices the viewer makes
};

// Small deterministic random generator, seeded per course
function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRICES = [29, 39, 49, 59, 69, 79];

function lastSixMonths() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth() - 5 + i, 1).toLocaleDateString(
      undefined,
      { month: "short" },
    ),
  );
}

export function mockStatsFor(v: Video, folder: Folder | null): CourseStats {
  const key = String(v.id ?? v.url ?? v.title);
  const r = seededRandom(hashString(key));
  const between = (min: number, max: number) =>
    Math.round(min + r() * (max - min));

  const price = PRICES[Math.floor(r() * PRICES.length)];
  const purchases = between(12, 320);
  const views = Math.round(purchases * (3 + r() * 9));
  const uniqueViewers = Math.round(views * (0.55 + r() * 0.3));
  const completionRate = between(35, 92);

  // Split ~60% of purchases across the last 6 months
  const weights = Array.from({ length: 6 }, () => 0.4 + r());
  const wSum = weights.reduce((a, b) => a + b, 0);
  const recent = Math.round(purchases * 0.6);
  const monthly = lastSixMonths().map((label, i) => ({
    label,
    value: Math.round((weights[i] / wSum) * recent),
  }));

  const last = new Date();
  last.setDate(last.getDate() - between(0, 20));

  // Same order of random draws as before, so Statistics numbers don't change
  const base = {
    key,
    video: v,
    title: v.title || "(untitled)",
    folder,
    price,
    purchases,
    revenue: purchases * price,
    refunds: Math.floor(purchases * r() * 0.04),
    views,
    uniqueViewers,
    likes: Math.round(uniqueViewers * (0.05 + r() * 0.2)),
    inCarts: between(0, 24),
    completionRate,
    avgProgress: Math.min(100, completionRate + between(5, 20)),
    rating: Math.round((3.6 + r() * 1.3) * 10) / 10,
    ratingCount: Math.round(purchases * (0.2 + r() * 0.4)),
    avgWatchMinutes: between(6, 34),
    decisionAccuracy: between(55, 94),
    lastPurchasedAt: last.toISOString(),
    monthly,
  };

  return {
    ...base,
    lengthMinutes: base.avgWatchMinutes + between(3, 15),
    decisionPoints: between(3, 14),
  };
}

/** Pass `priceOf` (USD) to use real base prices instead of mock ones, e.g. for sorting. */
export function buildCourses(
  videos: Video[],
  folders: Folder[],
  priceOf?: (key: string) => number | undefined,
): CourseStats[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  return videos.map((v) => {
    const c = mockStatsFor(v, (v.folder_id && byId.get(v.folder_id)) || null);
    return { ...c, price: priceOf?.(c.key) ?? c.price };
  });
}

export function toCartItem(c: CourseStats): CartItem {
  return {
    key: c.key,
    title: c.title,
    price: c.price,
    thumbnail: c.video.thumbnail_url || undefined,
    folderName: c.folder?.name,
    folderColor: c.folder?.color,
  };
}

/* ---------- Formatting ---------- */

export const fmtNum = (n: number) => new Intl.NumberFormat().format(n);
export const fmtMoney = (n: number) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
