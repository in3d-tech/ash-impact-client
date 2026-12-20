import { useCallback, useEffect, useState } from "react";
import { coursesApi } from "../api/courses";
import type { GeneratedCourse } from "../api/courses";

const POLL_MS = 60_000; // generation takes 15–30 min, so once a minute is plenty

function timeAgo(iso: string) {
  const mins = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ${mins % 60} min ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function PendingCourses() {
  const [courses, setCourses] = useState<GeneratedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCourses(await coursesApi.list("pending"));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(t);
  }, [load]);

  return (
    <div className="pending-page">
      <div className="section-head">
        <h2>
          <span>Pending courses</span>
          <span className="count">
            {courses?.length ? courses?.length : "error with length check this"}
          </span>
        </h2>
        <div className="head-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={load}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <p className="pending-intro">
        Courses sent to the video builder that aren't finished yet. Each one
        usually takes 15–30 minutes.
      </p>

      {error && <p className="error">{error}</p>}

      {!!courses.length && (
        <ul className="row-list pending-list">
          {courses.map((c) => (
            <li key={c.id} className="pending-row">
              <span className="pending-dot" aria-hidden="true" />
              <div className="row-id">
                <p className="row-name" dir="auto">
                  {c.topic || "(no topic)"}
                </p>
                <span className="row-sub">{c.createdBy}</span>
              </div>
              <div className="row-meta">
                <span className="pending-status">Pending</span>
                <span
                  className="row-meta-sub"
                  title={new Date(c.createdAt).toLocaleString()}
                >
                  Sent {timeAgo(c.createdAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && !courses.length && (
        <p className="empty">No courses are being generated right now.</p>
      )}
    </div>
  );
}
