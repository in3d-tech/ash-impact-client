import { useCallback, useMemo, useState } from "react";
import { fetchCourseStats } from "../api/admin";
import type { CourseDbStats } from "../api/admin";
import { useAdminData } from "../hooks/useAdminData";
import type { LibraryData } from "../hooks/useLibrary";
import SoftModal from "./SoftModal";
import { buildCourses, fmtDate, fmtMoney, fmtNum } from "./shop/courseData";
import type { CourseStats as SampleStats, MonthPoint } from "./shop/courseData";

// From the database: purchases (total and per month), revenue, likes, in carts, last purchased.
// Everything else is still a sample number from courseData.ts (shared with the shop).
type CourseStats = Omit<SampleStats, "lastPurchasedAt"> & {
  lastPurchasedAt: string | null; // null = never bought
};

/** The last 6 months, oldest first. UTC, like the months the server counts by. */
function monthlyPoints(counts: Record<string, number> = {}): MonthPoint[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1),
    );
    return {
      label: month.toLocaleDateString(undefined, {
        month: "short",
        timeZone: "UTC",
      }),
      value: counts[month.toISOString().slice(0, 7)] ?? 0,
    };
  });
}

/** Replaces the sample numbers we have real data for. No row = nothing yet, so zeros. */
function withDbStats(course: SampleStats, db?: CourseDbStats): CourseStats {
  return {
    ...course,
    purchases: db?.purchases ?? 0,
    revenue: db?.revenue ?? 0,
    likes: db?.likes ?? 0,
    inCarts: db?.inCarts ?? 0,
    lastPurchasedAt: db?.lastPurchasedAt ?? null,
    monthly: monthlyPoints(db?.monthly),
  };
}

type SortKey = "purchases" | "views" | "rating" | "title";
const SORTS: { id: SortKey; label: string }[] = [
  { id: "purchases", label: "Most bought" },
  { id: "views", label: "Most viewed" },
  { id: "rating", label: "Highest rated" },
  { id: "title", label: "A–Z" },
];

const maxBy = (list: CourseStats[], f: (c: CourseStats) => number) =>
  list.reduce((best, c) => (f(c) > f(best) ? c : best), list[0]);

const purchasesLabel = (n: number) =>
  `${fmtNum(n)} ${n === 1 ? "purchase" : "purchases"}`;

/* ---------- Small pieces ---------- */

function Chevron() {
  return (
    <svg
      className="row-chevron"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

// Purchases per month. The busiest month is labelled; hover a bar for the rest.
function MonthlyBars({ data }: { data: MonthPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.findIndex((d) => d.value === max);
  return (
    <figure className="mini-chart">
      <figcaption>Purchases, last 6 months</figcaption>
      <div
        className="mini-bars"
        role="img"
        aria-label={`Purchases per month: ${data
          .map((d) => `${d.label} ${d.value}`)
          .join(", ")}`}
      >
        {data.map((d, i) => (
          <div
            key={d.label + i}
            className={`mini-bar-col${i === peak ? " is-peak" : ""}`}
          >
            <span className="mini-bar-area">
              <span
                className="mini-bar"
                style={{ height: `${(d.value / max) * 100}%` }}
              >
                <span className="mini-bar-value">{d.value}</span>
              </span>
            </span>
            <span className="mini-bar-label">{d.label}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}

function CourseDetails({
  course,
  onClose,
}: {
  course: CourseStats;
  onClose: () => void;
}) {
  const tiles = [
    { label: "Purchases", value: fmtNum(course.purchases) },
    { label: "Revenue", value: fmtMoney(course.revenue) },
    { label: "Views", value: fmtNum(course.views) },
    { label: "Unique viewers", value: fmtNum(course.uniqueViewers) },
    { label: "Completion rate", value: `${course.completionRate}%` },
    {
      label: "Rating",
      value: `${course.rating.toFixed(1)} / 5`,
      sub: `${fmtNum(course.ratingCount)} ratings`,
    },
    { label: "Avg. watch time", value: `${course.avgWatchMinutes} min` },
    {
      label: "Decision accuracy",
      value: `${course.decisionAccuracy}%`,
      sub: "correct choices",
    },
  ];

  return (
    <SoftModal
      labelledBy="course-modal-title"
      className="course-modal"
      onClose={onClose}
      header={
        <div className="row-id">
          <h2 id="course-modal-title" className="row-name" dir="auto">
            {course.title}
          </h2>
          <span className="row-sub course-sub">
            {course.folder && (
              <>
                <span
                  className="folder-dot"
                  style={{ background: course.folder.color }}
                  aria-hidden="true"
                />
                <span dir="auto">{course.folder.name}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{fmtMoney(course.price)}</span>
          </span>
        </div>
      }
    >
      <dl className="stat-grid">
        {tiles.map((t) => (
          <div key={t.label}>
            <dt>{t.label}</dt>
            <dd>{t.value}</dd>
            {t.sub && <dd className="stat-sub">{t.sub}</dd>}
          </div>
        ))}
      </dl>

      <MonthlyBars data={course.monthly} />

      <dl className="stat-lines">
        <div>
          <dt>Likes</dt>
          <dd>{fmtNum(course.likes)}</dd>
        </div>
        <div>
          <dt>In carts right now</dt>
          <dd>{fmtNum(course.inCarts)}</dd>
        </div>
        <div>
          <dt>Average progress</dt>
          <dd>{course.avgProgress}%</dd>
        </div>
        <div>
          <dt>Refunds</dt>
          <dd>{fmtNum(course.refunds)}</dd>
        </div>
        <div>
          <dt>Last purchased</dt>
          <dd>
            {course.lastPurchasedAt ? fmtDate(course.lastPurchasedAt) : "Never"}
          </dd>
        </div>
      </dl>

      <p className="mock-note" role="note">
        Views, viewers, completion, progress, rating, watch time, decision
        accuracy and refunds are sample numbers.
      </p>
    </SoftModal>
  );
}

/* ---------- Page ---------- */

export default function Statistics({
  lib,
  active,
}: {
  lib: LibraryData;
  active: boolean; // true while this tab is open
}) {
  const {
    data: dbStats,
    error,
    retry,
  } = useAdminData(fetchCourseStats, active);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("purchases");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const closeDetails = useCallback(() => setSelectedKey(null), []);

  // Empty until the real numbers are in, so sample ones never show in their place
  const courses = useMemo(() => {
    if (!dbStats) return [];
    const byKey = new Map<string, CourseDbStats>(
      dbStats.map((s: any) => [s.key, s]),
    );
    return buildCourses(lib.videos, lib.folders).map((c) =>
      withDbStats(c, byKey.get(c.key)),
    );
  }, [lib.videos, lib.folders, dbStats]);

  const visible = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = terms.length
      ? courses.filter((c) => {
          const text = `${c.title} ${c.folder?.name ?? ""}`.toLowerCase();
          return terms.every((t) => text.includes(t));
        })
      : [...courses];
    return list.sort((a, b) =>
      sort === "title" ? a.title.localeCompare(b.title) : b[sort] - a[sort],
    );
  }, [courses, query, sort]);

  const selected = courses.find((c) => c.key === selectedKey) ?? null;

  const totals = useMemo(() => {
    if (!dbStats || !courses.length) return null;
    const sum = (f: (c: CourseStats) => number) =>
      courses.reduce((n, c) => n + f(c), 0);
    return {
      // Every sale, including courses that have since left the library
      purchases: dbStats.reduce((n: any, s: any) => n + s.purchases, 0),
      revenue: dbStats.reduce((n: any, s: any) => n + s.revenue, 0),
      views: sum((c) => c.views),
      completion: Math.round(sum((c) => c.completionRate) / courses.length),
    };
  }, [courses, dbStats]);

  const highlights = useMemo(() => {
    if (!courses.length) return [];
    const bought = maxBy(courses, (c) => c.purchases);
    const viewed = maxBy(courses, (c) => c.views);
    const rated = maxBy(courses, (c) => c.rating);
    const completed = maxBy(courses, (c) => c.completionRate);
    return [
      ...(bought.purchases > 0
        ? [
            {
              label: "Most bought",
              course: bought,
              value: purchasesLabel(bought.purchases),
            },
          ]
        : []),
      {
        label: "Most viewed",
        course: viewed,
        value: `${fmtNum(viewed.views)} views`,
      },
      {
        label: "Highest rated",
        course: rated,
        value: `${rated.rating.toFixed(1)} / 5`,
      },
      {
        label: "Best completion",
        course: completed,
        value: `${completed.completionRate}% finish it`,
      },
    ];
  }, [courses]);

  return (
    <div className="statistics">
      <header className="app-header">
        <h1 className="app-title">Statistics</h1>
        <p className="app-subtitle">
          How your courses are doing. Select a course to see its numbers.
        </p>
      </header>

      <p className="mock-note" role="note">
        Purchases, revenue, likes, carts and last purchased are real. Views,
        completion, ratings and the other figures are still sample numbers.
      </p>

      {error && (
        <p className="error" role="alert">
          {error}{" "}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={retry}
          >
            Try again
          </button>
        </p>
      )}

      {totals && (
        <>
          <dl className="stat-tiles">
            <div>
              <dt>Total purchases</dt>
              <dd>{fmtNum(totals.purchases)}</dd>
            </div>
            <div>
              <dt>Revenue</dt>
              <dd>{fmtMoney(totals.revenue)}</dd>
            </div>
            <div>
              <dt>Views</dt>
              <dd>{fmtNum(totals.views)}</dd>
            </div>
            <div>
              <dt>Avg. completion</dt>
              <dd>{totals.completion}%</dd>
            </div>
          </dl>

          <ul className="stat-highlights">
            {highlights.map((h) => (
              <li key={h.label}>
                <button
                  type="button"
                  className="stat-highlight"
                  onClick={() => setSelectedKey(h.course.key)}
                  aria-haspopup="dialog"
                >
                  <span className="stat-highlight-label">{h.label}</span>
                  <span className="stat-highlight-title" dir="auto">
                    {h.course.title}
                  </span>
                  <span className="stat-highlight-value">{h.value}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="section-head">
        <h2>
          <span>{query ? "Results" : "All courses"}</span>
          <span className="count">{visible.length}</span>
        </h2>
        <div className="head-actions">
          <label className="stat-sort">
            <span>Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {courses.length > 0 && (
        <div className="search stat-search">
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
      )}

      {visible.length > 0 && (
        <ul className="row-list">
          {visible.map((c) => (
            <li key={c.key}>
              <button
                type="button"
                className="row-btn"
                onClick={() => setSelectedKey(c.key)}
                aria-haspopup="dialog"
              >
                <span className="row-id">
                  <span className="row-name" dir="auto">
                    {c.title}
                  </span>
                  {c.folder && (
                    <span className="row-sub course-sub" dir="auto">
                      <span
                        className="folder-dot"
                        style={{ background: c.folder.color }}
                        aria-hidden="true"
                      />
                      {c.folder.name}
                    </span>
                  )}
                </span>
                <span className="row-meta">
                  <span className="row-meta-main">
                    {purchasesLabel(c.purchases)}
                  </span>
                  <span className="row-meta-sub">
                    {fmtNum(c.views)} views · ★ {c.rating.toFixed(1)}
                  </span>
                </span>
                <Chevron />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!dbStats && !error && <p className="empty">Loading statistics…</p>}
      {dbStats && !courses.length && <p className="empty">No courses yet.</p>}
      {!!courses.length && !visible.length && (
        <p className="empty">No courses match “{query}”.</p>
      )}

      {selected && <CourseDetails course={selected} onClose={closeDetails} />}
    </div>
  );
}
