import { useCallback, useMemo, useState } from "react";
import { fetchUsers } from "../api/admin";
import type { AdminUser } from "../api/admin";
import { useAdminData } from "../hooks/useAdminData";
import SoftModal from "./SoftModal";
import { fmtDate, fmtMoney } from "./shop/courseData";

const displayName = (u: AdminUser) => u.name || u.email;

const totalSpent = (u: AdminUser) =>
  u.courses.reduce((sum, c) => sum + c.price, 0);

const coursesLabel = (n: number) => `${n} ${n === 1 ? "course" : "courses"}`;

function UserDetails({
  user,
  onClose,
}: {
  user: AdminUser;
  onClose: () => void;
}) {
  return (
    <SoftModal
      labelledBy="user-modal-title"
      className="user-modal"
      onClose={onClose}
      header={
        <div className="user-head">
          <span className="user-avatar" aria-hidden="true">
            {displayName(user).charAt(0).toUpperCase()}
          </span>
          <div className="row-id">
            <h2 id="user-modal-title" className="row-name" dir="auto">
              {displayName(user)}
            </h2>
            <span className="row-sub">{user.email}</span>
          </div>
        </div>
      }
    >
      <dl className="user-stats">
        <div>
          <dt>Joined</dt>
          <dd>{fmtDate(user.createdAt)}</dd>
        </div>
        <div>
          <dt>Courses</dt>
          <dd>{user.courses.length}</dd>
        </div>
        <div>
          <dt>Spent</dt>
          <dd>{fmtMoney(totalSpent(user))}</dd>
        </div>
      </dl>

      <h3 className="user-courses-title">Courses bought</h3>

      {user.courses.length ? (
        <ul className="user-courses">
          {user.courses.map((p) => (
            <li key={p.key} className="user-course">
              <div className="user-course-info">
                <span className="user-course-title" dir="auto">
                  {p.title}
                </span>
                <span className="user-course-meta">
                  {p.purchasedAt && `Bought ${fmtDate(p.purchasedAt)} · `}
                  {fmtMoney(p.price)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="user-empty">No courses bought yet.</p>
      )}
    </SoftModal>
  );
}

export default function Users({ active }: { active: boolean }) {
  // `active` is true while this tab is open
  const { data: users, error, retry } = useAdminData(fetchUsers, active);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = users?.find((u) => u.id === selectedId) ?? null;
  const closeDetails = useCallback(() => setSelectedId(null), []);

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!users) return [];
    if (!terms.length) return users;
    return users.filter((u) => {
      const text = `${displayName(u)} ${u.email}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [users, query]);

  return (
    <div className="users">
      <header className="app-header">
        <h1 className="app-title">Users</h1>
        <p className="app-subtitle">
          Everyone with an account. Select a user to see the courses they've
          bought.
        </p>
      </header>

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
          placeholder="Search by name or email"
          aria-label="Search users"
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
          <span>{query ? "Results" : "All users"}</span>
          <span className="count">{filtered.length}</span>
        </h2>
      </div>

      <ul className="row-list">
        {filtered.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              className="row-btn"
              onClick={() => setSelectedId(u.id)}
              aria-haspopup="dialog"
            >
              <span className="user-avatar" aria-hidden="true">
                {displayName(u).charAt(0).toUpperCase()}
              </span>
              <span className="row-id">
                <span className="row-name" dir="auto">
                  {displayName(u)}
                </span>
                <span className="row-sub">{u.email}</span>
              </span>
              <span className="row-meta">
                <span className="row-meta-main">
                  {coursesLabel(u.courses.length)}
                </span>
                <span className="row-meta-sub">
                  Joined {fmtDate(u.createdAt)}
                </span>
              </span>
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
            </button>
          </li>
        ))}
      </ul>

      {!users && !error && <p className="empty">Loading users…</p>}
      {users && !filtered.length && (
        <p className="empty">
          {query ? `No users match “${query}”.` : "No users yet."}
        </p>
      )}

      {selected && <UserDetails user={selected} onClose={closeDetails} />}
    </div>
  );
}
