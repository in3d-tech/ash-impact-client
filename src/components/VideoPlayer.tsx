import { useEffect, useRef, useState } from "react";
import {
  PLAY_ORIGIN,
  playId,
  progressApi,
  type ProgressSummary,
  type SavedProgress,
} from "../api/progress";
import type { Video } from "../hooks/useLibrary";

interface Props {
  video: Video;
  onClose: () => void;
  onProgress: (videoId: string, progress: ProgressSummary) => void; // keep stable (useCallback)
}

/**
 * Plays a video and, if the video supports it, resumes and saves the user's place.
 * Videos without support never send these messages, so they just play as normal.
 */
export default function VideoPlayer({ video, onClose, onProgress }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const videoId = playId(video.playUrl);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    videoId ? "loading" : "ready",
  );

  useEffect(() => {
    if (!videoId) return;
    let settled = false;
    let saved: SavedProgress | null = null;
    let canSave = false;

    // The iframe only appears after this, so the video can't start (and save
    // over the user's place) before we know where they left off.
    const settle = (result: SavedProgress | null, ok: boolean) => {
      if (settled) return;
      settled = true;
      saved = result;
      canSave = ok;
      setStatus(ok ? "ready" : "failed");
    };
    const timer = setTimeout(() => settle(null, false), 10_000);
    progressApi.get(videoId).then(
      (p) => settle(p, true),
      () => settle(null, false),
    );

    const onMessage = (e: MessageEvent) => {
      const frame = frameRef.current?.contentWindow;
      if (!frame || e.origin !== PLAY_ORIGIN || e.source !== frame) return;
      const { source, event, detail } = e.data ?? {};
      if (source !== "nesoi" || detail?.video !== videoId) return;

      if (event === "progress_ready") {
        frame.postMessage(
          {
            source: "nesoi-host",
            type: "restore",
            scene: saved?.scene,
            state: saved?.state,
          },
          PLAY_ORIGIN,
        );
      }
      if (event === "progress" && canSave) {
        progressApi.save(videoId, detail).then(
          (p) => onProgress(videoId, p),
          (err) => console.warn("Could not save progress:", err),
        );
      }
    };
    window.addEventListener("message", onMessage);

    return () => {
      settled = true;
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, [videoId, onProgress]);

  let src = video.playUrl ?? undefined;
  if (src && videoId) {
    const url = new URL(src);
    url.searchParams.set("progress", "host");
    src = url.toString();
  }

  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="player" role="dialog" aria-modal="true">
        <div className="player-bar">
          <h3>{video.title || "(untitled)"}</h3>
          <div className="player-actions">
            <a
              className="btn btn-ghost btn-sm"
              href={video.playUrl ?? undefined}
              target="_blank"
              rel="noreferrer"
            >
              Open in new tab
            </a>
            <button className="btn btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        {status === "failed" && (
          <p className="progress-notice" role="status">
            We couldn't load your saved place, so progress won't be saved this
            time. Close and reopen the video to try again.
          </p>
        )}
        {status === "loading" ? (
          <p className="player-loading">Loading...</p>
        ) : (
          <iframe
            ref={frameRef}
            title={video.title || "Video"}
            src={src}
            allow="microphone; camera; autoplay; fullscreen"
          />
        )}
      </div>
    </div>
  );
}
