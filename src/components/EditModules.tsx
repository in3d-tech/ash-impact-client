import { useEffect, useMemo, useState } from "react";
import type { Video } from "../hooks/useLibrary";
import { apiFetch } from "../api/client";
import { refreshNotifications } from "../hooks/useNotifications";

type EditableVideo = Video & {
  folderName?: string | null;
  status?: string;
};

/**
 * "Edit modules" tab inside Create courses (admin only).
 * Lists every video by title; clicking one opens the edit modal, which sends
 * "I am looking to edit this video: <id>: <changes>" to Nessa via the server.
 * The edit then shows up under Pending courses.
 */
export default function EditModules({
  videos = [],
  onRefresh,
  refreshing = false,
  onViewPending,
}: {
  videos?: EditableVideo[];
  onRefresh?: () => void;
  refreshing?: boolean;
  onViewPending?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<EditableVideo | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [changeRequest, setChangeRequest] = useState("");
  const [showVideo, setShowVideo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // A–Z by title, then filtered by every search word
  const sorted = useMemo(
    () =>
      [...videos].sort((a, b) =>
        (a.title || "").localeCompare(b.title || "", undefined, {
          sensitivity: "base",
        }),
      ),
    [videos],
  );

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return sorted;
    return sorted.filter((v) => {
      const hay = `${v.title || "(untitled)"} ${v.id ?? ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [sorted, query]);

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

  // Escape closes the modal (unless the title field is handling it)
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !editingTitle) closeEditor();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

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
      refreshNotifications(); // shows it under the bell right away
      setNotice(
        `Edit sent for “${editing.title || "(untitled)"}”. It can take 15–30 minutes.`,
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

  return (
    <div className="edit-page">
      <div className="section-head">
        <h2>
          <span>Edit modules</span>
          <span className="count">{videos.length}</span>
        </h2>
        {onRefresh && (
          <div className="head-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={onRefresh}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        )}
      </div>

      <p className="pending-intro">
        Pick a module and describe what you'd like changed. Edits are sent to
        the video builder and appear under Pending courses while they're being
        made.
      </p>

      {notice && (
        <div className="edit-notice" role="status">
          <span dir="auto">{notice}</span>
          {onViewPending && (
            <button className="btn btn-ghost btn-sm" onClick={onViewPending}>
              View pending courses
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {videos.length > 0 && (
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
            placeholder="Search by title or ID"
            aria-label="Search modules"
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

      {!!filtered.length && (
        <ul className="row-list edit-list">
          {filtered.map((v) => (
            <li key={v.id ?? v.url}>
              <button
                type="button"
                className="edit-row"
                onClick={() => openEditor(v)}
              >
                <span className="edit-thumb" aria-hidden="true">
                  {v.thumbnail_url && (
                    <img src={v.thumbnail_url} alt="" loading="lazy" />
                  )}
                </span>
                <span className="row-id">
                  <span className="row-name" dir="auto">
                    {v.title || "(untitled)"}
                  </span>
                  <span className="row-sub">{v.id ?? "No ID yet"}</span>
                </span>
                {v.folderName && (
                  <span className="row-meta-sub" dir="auto">
                    {v.folderName}
                  </span>
                )}
                <span className="edit-cta" aria-hidden="true">
                  Edit
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!videos.length && (
        <p className="empty">No modules yet. Try Refresh.</p>
      )}
      {!!videos.length && !filtered.length && (
        <p className="empty">No modules match “{query}”.</p>
      )}

      {/* ---------- Edit modal (moved from My courses) ---------- */}
      {editing && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeEditor();
          }}
        >
          <div
            className="player"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-modal-title"
          >
            <div className="player-bar">
              <h3 id="edit-modal-title">Edit video</h3>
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
                      disabled={saving}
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
                  autoFocus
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
                <dd style={{ margin: 0 }}>{editing.id ?? "-"}</dd>
                <dt>URL</dt>
                <dd style={{ margin: 0, overflowWrap: "anywhere" }}>
                  {editing.url}
                </dd>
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
    </div>
  );
}
