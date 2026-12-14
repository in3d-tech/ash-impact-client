import { useEffect, useMemo, useState } from "react";
import type { LibraryData, Video } from "../hooks/useLibrary";

interface Props {
  lib: LibraryData;
  error: string | null;
  onRefresh: () => void;
}

export default function Explore({ lib, error, onRefresh }: Props) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Video | null>(null);

  // Look up a video's folder (shown as a small category label on each card)
  const folders = useMemo(
    () => new Map(lib.folders.map((f) => [f.id, f])),
    [lib.folders],
  );

  // Matches the title or the folder name; every word must match
  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return lib.videos;
    return lib.videos.filter((v: any) => {
      const text = `${v.title || "(untitled)"} ${
        folders.get(v.folder_id)?.name ?? ""
      }`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [lib.videos, folders, query]);

  // Close the player with Escape
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <div className="explore">
      <header className="app-header">
        <h1 className="app-title">Explore courses</h1>
        <p className="app-subtitle">
          Browse every training video and find the right one for your team.
        </p>
      </header>

      <div className="search explore-search">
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
          placeholder="Search courses"
          aria-label="Search courses"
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

      <div className="section-head">
        <h2>
          <span>{query ? "Results" : "All courses"}</span>
          <span className="count">{filtered.length}</span>
        </h2>
        <div className="head-actions">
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

      <ul className="video-grid">
        {filtered.map((v: any) => {
          const folder = folders.get(v.folder_id);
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
                <span className="card-title" dir="auto">
                  {v.title || "(untitled)"}
                </span>
                {folder && (
                  <span className="card-meta" dir="auto">
                    <span
                      className="folder-dot"
                      style={{ background: folder.color }}
                      aria-hidden="true"
                    />
                    {folder.name}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!lib.videos.length && <p className="empty">No courses yet.</p>}
      {!!lib.videos.length && !filtered.length && (
        <p className="empty">No courses match “{query}”.</p>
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
                  href={selected.playUrl}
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
              src={selected.playUrl}
              allow="microphone; camera; autoplay; fullscreen"
            />
          </div>
        </div>
      )}
    </div>
  );
}
