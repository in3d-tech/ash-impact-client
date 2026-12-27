import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../api/client";

export interface Folder {
  id: string;
  name: string;
  color: string;
  video_count: number;
}

export interface Video {
  id: string;
  title: string;
  url: string | null;
  playUrl: string | null; // null when the user hasn't bought it
  status: string;
  thumbnail_url?: string;
  folder_id?: string | null;
  folderName?: string | null;
}

export interface LibraryData {
  videos: Video[];
  folders: Folder[];
  updatedAt: string | null;
  refreshing: boolean;
  lastError: string | null;
}

/** Loads on mount, and again whenever `reloadKey` changes. */
export function useLibrary(reloadKey = "") {
  const [lib, setLib] = useState<LibraryData>({
    videos: [],
    folders: [],
    updatedAt: null,
    refreshing: false,
    lastError: null,
  });
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0); // ignore a slow answer that a newer one has overtaken

  const load = useCallback(async () => {
    const id = ++latest.current;
    const data = await apiFetch<Partial<LibraryData>>("/api/library");
    if (id !== latest.current) return;
    setLib({
      videos: data.videos ?? [],
      folders: data.folders ?? [],
      updatedAt: data.updatedAt ?? null,
      refreshing: data.refreshing ?? false,
      lastError: data.lastError ?? null,
    });
    setError(null);
  }, []);

  useEffect(() => {
    load().catch(() => setError("Could not load library"));
  }, [load, reloadKey]);

  // Keep polling for as long as the server says it's refreshing
  useEffect(() => {
    if (!lib.refreshing) return;
    const id = setInterval(() => {
      load().catch(() => {});
    }, 3000);
    return () => clearInterval(id);
  }, [lib.refreshing, load]);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await apiFetch("/api/library/refresh", { method: "POST" });
    } catch {
      return setError("Could not start refresh");
    }
    setLib((l) => ({ ...l, refreshing: true })); // starts the polling effect
  }, []);

  return useMemo(() => ({ lib, error, refresh }), [lib, error, refresh]);
}
