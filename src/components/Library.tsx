import { useMemo, useState } from "react";
import type { Folder, LibraryData, Video } from "../hooks/useLibrary";
import { apiFetch } from "../api/client";

type EditableVideo = Video & {
  folderName?: string;
  status?: string;
};

interface Props {
  lib: LibraryData;
  error: string | null;
  onRefresh: () => void;
  folder: Folder | null; // null = All
  canEdit?: boolean; // admins only: the edit route is admin-only
}

export default function Library({
  lib,
  error,
  onRefresh,
  folder,
  canEdit = false,
}: Props) {
  const [selected, setSelected] = useState<Video | null>(null);
  const [query, setQuery] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editing, setEditing] = useState<EditableVideo | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [playing, setPlaying] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [changeRequest, setChangeRequest] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openEditor = (v: EditableVideo) => {
    setEditing(v);
    setDraftTitle(v.title || "");
    setChangeRequest("");
    setSaveError(null);
    setEditingTitle(false);
    setShowVideo(false);
    setPlaying(false);
  };

  const closeEditor = () => {
    if (saving) return; // don't lose track of a request that's still sending
    setEditing(null);
    setSaveError(null);
    setEditingTitle(false);
    setShowVideo(false);
    setPlaying(false);
  };

  // Sends the edit to Nessa via the server; it then shows under Pending courses
  const handleSave = async () => {
    if (!editing || saving) return;

    const edit = changeRequest.trim();
    const title = draftTitle.trim();
    const titleChanged = !!title && title !== (editing.title || "");

    if (!edit && !titleChanged) {
      setSaveError("Describe the changes you'd like, or change the title.");
      return;
    }
    if (!editing.id) {
      setSaveError(
        "This video has no ID yet, so it can't be edited. Try Refresh.",
      );
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await apiFetch<{ jobId: string }>("/api/library/edit", {
        method: "POST",
        body: JSON.stringify({
          videoId: editing.id,
          edit,
          title: titleChanged ? title : undefined,
        }),
      });
      setNotice(
        `Edit sent for “${editing.title || "(untitled)"}”. It can take 15–30 minutes; ` +
          `you can follow it under Create courses → Pending courses.`,
      );
      setSaving(false);
      setEditing(null);
      setEditingTitle(false);
      setShowVideo(false);
      setPlaying(false);
    } catch (e) {
      setSaveError((e as Error).message || "Could not send the edit.");
      setSaving(false);
    }
  };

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

  const inEditMode = canEdit && editMode;

  const handleVideoClick = (v: Video | any) => {
    if (inEditMode) {
      openEditor(v);
      return;
    }
    setSelected(v);
  };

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
          {canEdit && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setEditMode((m) => !m)}
              aria-pressed={editMode}
            >
              {editMode ? "Done editing" : "Edit mode"}
            </button>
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

      {notice && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            margin: "0 0 16px",
            padding: "10px 14px",
            borderRadius: 10,
            background: "color-mix(in oklab, #22c55e 12%, transparent)",
          }}
        >
          <span style={{ flex: 1 }} dir="auto">
            {notice}
          </span>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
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
            <button
              className={`video-card${inEditMode ? " editing" : ""}`}
              onClick={() => handleVideoClick(v)}
              style={
                inEditMode
                  ? {
                      outline: "3px solid #f97316",
                      outlineOffset: "-3px",
                      borderRadius: 12,
                    }
                  : undefined
              }
            >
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
            : "No videos yet. Create your first training video above."}
        </p>
      )}
      {!!inFolder.length && !filtered.length && (
        <p className="empty">No videos match “{query}”.</p>
      )}
      {editing && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditor();
          }}
        >
          <div className="player" role="dialog" aria-modal="true">
            <div className="player-bar">
              <h3>Edit video</h3>
              <div className="player-actions">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={closeEditor}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-sm"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Sending…" : "Send edit"}
                </button>
              </div>
            </div>

            <div style={{ padding: 16, display: "grid", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {editingTitle ? (
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={() => setEditingTitle(false)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setEditingTitle(false);
                      if (e.key === "Escape") {
                        setDraftTitle(editing.title || "");
                        setEditingTitle(false);
                      }
                    }}
                    aria-label="Video title"
                    dir="auto"
                    autoFocus
                    style={{ flex: 1, fontSize: 18, fontWeight: 600 }}
                  />
                ) : (
                  <>
                    <h4 dir="auto" style={{ margin: 0, fontSize: 18 }}>
                      {draftTitle || "(untitled)"}
                    </h4>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditingTitle(true)}
                      aria-label="Edit title"
                      title="Edit title"
                      style={{ padding: 4, lineHeight: 0 }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>
                  </>
                )}
              </div>

              <label style={{ display: "grid", gap: 6 }}>
                <span>Describe the changes you'd like to apply</span>
                <textarea
                  value={changeRequest}
                  onChange={(e) => setChangeRequest(e.target.value)}
                  rows={5}
                  dir="auto"
                  placeholder="e.g. Shorten the intro and add a section on emergency procedures"
                  style={{ resize: "vertical" }}
                  disabled={saving}
                />
              </label>

              {saveError && (
                <p className="error" role="alert" style={{ margin: 0 }}>
                  {saveError}
                </p>
              )}

              <dl
                style={{
                  display: "grid",
                  gridTemplateColumns: "auto 1fr",
                  gap: "4px 12px",
                  margin: 0,
                  fontSize: 13,
                }}
              >
                <dt>Status</dt>
                <dd style={{ margin: 0 }}>{editing.status ?? "-"}</dd>
                <dt>Folder</dt>
                <dd style={{ margin: 0 }}>{editing.folderName ?? "-"}</dd>
                <dt>ID</dt>
                <dd style={{ margin: 0 }}>{editing.id}</dd>
                <dt>URL</dt>
                <dd style={{ margin: 0 }}>{editing.url}</dd>
              </dl>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setShowVideo((s) => !s);
                  setPlaying(false);
                }}
                aria-expanded={showVideo}
                style={{ justifySelf: "start" }}
              >
                {showVideo ? "Hide video" : "Show video"}
              </button>

              {showVideo && (
                <div
                  style={{
                    position: "relative",
                    aspectRatio: "16 / 9",
                    background: "#000",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {playing ? (
                    <iframe
                      title={editing.title || "Video"}
                      src={editing.playUrl}
                      allow="microphone; camera; autoplay; fullscreen"
                      style={{ width: "100%", height: "100%", border: 0 }}
                    />
                  ) : (
                    <button
                      onClick={() => setPlaying(true)}
                      aria-label="Play video"
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        padding: 0,
                        border: 0,
                        background: "none",
                        cursor: "pointer",
                      }}
                    >
                      {editing.thumbnail_url && (
                        <img
                          src={editing.thumbnail_url}
                          alt=""
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          top: "50%",
                          left: "50%",
                          transform: "translate(-50%, -50%)",
                          width: 64,
                          height: 64,
                          borderRadius: "50%",
                          background: "rgba(0,0,0,0.6)",
                          color: "#fff",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="28"
                          height="28"
                          fill="currentColor"
                        >
                          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
                        </svg>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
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
