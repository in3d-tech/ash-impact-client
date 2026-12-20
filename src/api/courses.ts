import { apiFetch } from "./client";

export type CourseStatus = "pending" | "failed" | "succeeded";

export interface GeneratedCourse {
  id: string;
  requestId: string;
  topic: string;
  createdBy: string; // email of the admin who sent it
  status: CourseStatus;
  error?: string;
  video?: { id?: string; title?: string; playUrl?: string; editUrl?: string };
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export const coursesApi = {
  async list(status?: CourseStatus): Promise<GeneratedCourse[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const data = await apiFetch<{ courses: GeneratedCourse[] }>(
      `/api/courses${qs}`,
    );
    return data.courses;
  },
};
