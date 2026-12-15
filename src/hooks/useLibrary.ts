import { useCallback, useEffect, useState } from "react";

const API = "http://localhost:3000"; // "https://ash-impact-server.onrender.com"; // "http://localhost:3000";

export interface Folder {
  id: string;
  name: string;
  color: string;
  video_count: number;
}

export interface Video {
  id: string;
  title: string;
  url: string;
  playUrl: string;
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

export function useLibrary() {
  const [lib, setLib] = useState<LibraryData>({
    videos: [],
    folders: [],
    updatedAt: null,
    refreshing: false,
    lastError: null,
  });
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`${API}/api/library`);
    const data = await res.json();
    setLib({ ...data, folders: data.folders ?? [], videos: data.videos ?? [] });
  }, []);

  // Load once on mount
  useEffect(() => {
    load().catch(() => setError("Could not load library"));
  }, [load]);

  // Keep polling for as long as the server says it's refreshing
  useEffect(() => {
    if (!lib.refreshing) return;
    const id = setInterval(() => {
      load().catch(() => {});
    }, 3000);
    return () => clearInterval(id);
  }, [lib.refreshing, load]);

  async function refresh() {
    setError(null);
    try {
      const res = await fetch(`${API}/api/library/refresh`, { method: "POST" });
      if (!res.ok) throw new Error();
    } catch {
      return setError("Could not start refresh");
    }
    setLib((l) => ({ ...l, refreshing: true })); // starts the polling effect
  }

  useEffect(() => {
    console.log({ lib });
  }, [lib]);

  return { lib, error, refresh };
}
