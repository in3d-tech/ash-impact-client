import { apiFetch } from "./client";
import type { User } from "./auth";

export type PurchasedCourse = {
  key: string;
  title: string;
  price: number; // what it cost when it was bought
  purchasedAt?: string; // ISO date
};

export type AdminUser = User & {
  createdAt: string; // ISO date
  courses: PurchasedCourse[];
};

/** Numbers that come from the database. Courses nobody touched have no row. */
export type CourseDbStats = {
  key: string; // same key as in the shop (the video id)
  purchases: number;
  revenue: number;
  likes: number;
  inCarts: number;
  lastPurchasedAt: string | null; // ISO date
  monthly: Record<string, number>; // purchases per month, e.g. { "2026-12": 3 }
};

// The return types are written out so they hold however apiFetch itself is typed.
export async function fetchUsers(): Promise<AdminUser[]> {
  const res = (await apiFetch("/api/admin/users")) as { users: AdminUser[] };
  return res.users;
}

export async function fetchCourseStats(): Promise<CourseDbStats[]> {
  const res = (await apiFetch("/api/admin/course-stats")) as {
    courses: CourseDbStats[];
  };
  return res.courses;
}
