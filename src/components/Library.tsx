import { useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import type { Folder, LibraryData, Video } from "../hooks/useLibrary";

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
        {filtered.map((v: any) => (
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
            </button>
          </li>
        ))}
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
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="player" role="dialog" aria-modal="true">
            <div className="player-bar">
              <h3>{selected.title || "(untitled)"}</h3>
              <div className="player-actions">
                <a
                  className="btn btn-ghost btn-sm"
                  href={selected.playUrl ?? undefined}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in new tab
                </a>
                <button
                  className="btn btn-sm"
                  onClick={() => setSelected(null)}
                >
                  Close
                </button>
              </div>
            </div>
            <iframe
              title={selected.title || "Video"}
              src={selected.playUrl ?? undefined}
              allow="microphone; camera; autoplay; fullscreen"
            />
          </div>
        </div>
      )}
    </div>
  );
}
