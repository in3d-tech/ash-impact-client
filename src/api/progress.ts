import { apiFetch } from "./client";

export const PLAY_ORIGIN = "https://play.nesoi.ai";

export interface ProgressSummary {
  percent: number;
  completed: boolean;
}
export type ProgressMap = Record<string, ProgressSummary>;

export interface SavedProgress {
  scene?: string;
  state?: unknown;
}

/** The ID progress is saved under: the part after play.nesoi.ai/. Null for other links. */
export function playId(playUrl: string | null | undefined): string | null {
  if (!playUrl) return null;
  try {
    const url = new URL(playUrl);
    const id = url.pathname.replace(/^\/|\/$/g, "");
    return url.origin === PLAY_ORIGIN && /^[\w-]{1,80}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Saves go out one at a time, so an older update can never overwrite a newer one
let queue: Promise<unknown> = Promise.resolve();

export const progressApi = {
  async list(): Promise<ProgressMap> {
    const data = await apiFetch<{ progress: ProgressMap }>("/api/progress");
    return data.progress;
  },

  async get(videoId: string): Promise<SavedProgress | null> {
    await queue; // closed and reopened quickly: let the last save land first
    const data = await apiFetch<{ saved: SavedProgress | null }>(
      `/api/progress/${videoId}`,
    );
    return data.saved;
  },

  save(videoId: string, update: unknown): Promise<ProgressSummary> {
    const body = JSON.stringify(update);
    const result = queue.then(() =>
      apiFetch<ProgressSummary>(`/api/progress/${videoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        // Lets the save finish if the tab closes. Browsers reject this above 64 KB.
        keepalive: new Blob([body]).size < 60_000,
        signal: AbortSignal.timeout(15_000),
      }),
    );
    queue = result.catch(() => {});
    return result;
  },
};
