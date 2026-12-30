import { useCallback, useEffect, useMemo, useState } from "react";
import {
  playId,
  progressApi,
  type ProgressMap,
  type ProgressSummary,
} from "../api/progress";
import { useAuth } from "../context/AuthContext";
import type { Folder, LibraryData, Video } from "../hooks/useLibrary";
import VideoPlayer from "./VideoPlayer";
import "./progress.css";

// Editing moved to Create courses → Edit modules (EditModules.tsx)

interface Props {
  lib: LibraryData;
  error: string | null;
  onRefresh: () => void;
  folder: Folder | null; // null = All
}

export default function Library({ lib, error, onRefresh, folder }: Props) {
  const { isAdmin } = useAuth();
  const [selected, setSelected] = useState<Video | null>(null);
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<ProgressMap>({}); // by play-link ID

  useEffect(() => {
    progressApi
      .list()
      .then((all) => setProgress((live) => ({ ...all, ...live })))
      .catch(() => {}); // no bars, but the library still works
  }, []);

  // Each save returns the new percentage, so the card is up to date on close
  const onProgress = useCallback((videoId: string, p: ProgressSummary) => {
    setProgress((all) => ({ ...all, [videoId]: p }));
  }, []);

  // First narrow by folder, then by search
  const inFolder = useMemo(
    () =>
      folder ? lib.videos.filter((v) => v.folder_id === folder.id) : lib.videos,
    [lib.videos, folder],
  );

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return inFolder;
    return inFolder.filter((v) => {
      const title = (v.title || "(untitled)").toLowerCase();
      return terms.every((t) => title.includes(t));
    });
  }, [inFolder, query]);

  return (
    <div>
      <div className="section-head">
        <h2>
          <span dir="auto">{folder ? folder.name : "Your videos"}</span>
          <span className="count">{inFolder.length}</span>
        </h2>
        <div className="head-actions">
          {lib.updatedAt && (
            <span className="meta">
              Updated {new Date(lib.updatedAt).toLocaleString()}
            </span>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={onRefresh}
            disabled={lib.refreshing}
          >
            {lib.refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {(error || lib.lastError) && (
        <p className="error">{error || lib.lastError}</p>
      )}

      {inFolder.length > 0 && (
        <div className="search">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search your videos"
            aria-label="Search videos"
          />
          {query && (
            <button
              className="search-clear"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      )}

      <ul className="video-grid">
        {filtered.map((v) => {
          const p = progress[playId(v.playUrl) ?? ""];
          return (
            <li key={v.id ?? v.url}>
              <button className="video-card" onClick={() => setSelected(v)}>
                <span className="thumb">
                  {v.thumbnail_url && (
                    <img src={v.thumbnail_url} alt="" loading="lazy" />
                  )}
                  <span className="play-badge" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="currentColor"
                    >
                      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
                    </svg>
                  </span>
                </span>
                <span className="card-title">{v.title || "(untitled)"}</span>
                {p && (
                  <>
                    <span className="progress" aria-hidden="true">
                      <span
                        className="progress-fill"
                        style={{ width: `${p.percent}%` }}
                      />
                    </span>
                    <span className="progress-label">
                      {p.completed ? "Completed" : `${p.percent}% complete`}
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!inFolder.length && (
        <p className="empty">
          {folder
            ? "No videos in this folder yet."
            : isAdmin
              ? "No videos yet. Add one under Create courses."
              : "You don't have any courses yet. Find one under Explore courses."}
        </p>
      )}
      {!!inFolder.length && !filtered.length && (
        <p className="empty">No videos match “{query}”.</p>
      )}

      {selected && (
        <VideoPlayer
          key={selected.id ?? selected.url}
          video={selected}
          onClose={() => setSelected(null)}
          onProgress={onProgress}
        />
      )}
    </div>
  );
}
