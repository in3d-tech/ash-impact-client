import { useCallback, useEffect, useMemo, useState } from "react";

type Purchase = {
  title: string;
  purchasedAt: string; // ISO date
  price: number;
  progress: number; // 0–100
};

type MockUser = {
  id: string;
  name: string;
  email: string;
  joinedAt: string; // ISO date
  purchases: Purchase[];
};

// TODO: replace with real users from the server
const MOCK_USERS: MockUser[] = [
  {
    id: "u1",
    name: "Noa Levi",
    email: "noa.levi@example.com",
    joinedAt: "2026-03-02",
    purchases: [
      {
        title: "Psychological First Aid",
        purchasedAt: "2026-03-04",
        price: 49,
        progress: 100,
      },
      {
        title: "Managing Stress at Work",
        purchasedAt: "2026-05-18",
        price: 79,
        progress: 64,
      },
      {
        title: "De-escalation in a Crisis",
        purchasedAt: "2026-09-10",
        price: 59,
        progress: 12,
      },
    ],
  },
  {
    id: "u2",
    name: "Daniel Cohen",
    email: "daniel.cohen@example.com",
    joinedAt: "2026-06-21",
    purchases: [
      {
        title: "Responding to a Disclosure of Domestic Abuse",
        purchasedAt: "2026-06-22",
        price: 69,
        progress: 88,
      },
    ],
  },
  {
    id: "u3",
    name: "Maya Friedman",
    email: "maya.f@example.com",
    joinedAt: "2026-01-15",
    purchases: [
      {
        title: "Trauma-Informed Care Basics",
        purchasedAt: "2026-01-16",
        price: 39,
        progress: 100,
      },
      {
        title: "Supporting Colleagues After a Critical Incident",
        purchasedAt: "2026-02-28",
        price: 59,
        progress: 100,
      },
      {
        title: "Psychological First Aid",
        purchasedAt: "2026-04-07",
        price: 49,
        progress: 45,
      },
      {
        title: "Panic Attacks: What to Do in the Moment",
        purchasedAt: "2026-11-30",
        price: 29,
        progress: 0,
      },
    ],
  },
  {
    id: "u4",
    name: "Omar Haddad",
    email: "omar.haddad@example.com",
    joinedAt: "2026-10-05",
    purchases: [
      {
        title: "De-escalation in a Crisis",
        purchasedAt: "2026-10-06",
        price: 59,
        progress: 30,
      },
      {
        title: "Managing Stress at Work",
        purchasedAt: "2026-10-06",
        price: 79,
        progress: 5,
      },
    ],
  },
  {
    id: "u5",
    name: "Sarah Klein",
    email: "sarah.klein@example.com",
    joinedAt: "2026-12-01",
    purchases: [],
  },
];

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const fmtMoney = (n: number) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const totalSpent = (u: MockUser) =>
  u.purchases.reduce((sum, p) => sum + p.price, 0);

const coursesLabel = (n: number) => `${n} ${n === 1 ? "course" : "courses"}`;

// Keep in sync with the close animation in dashboard.css
const CLOSE_MS = 200;

function UserDetails({
  user,
  onClose,
}: {
  user: MockUser;
  onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);

  // Play the close animation, then unmount. Skipped if the user prefers reduced motion.
  const requestClose = useCallback(() => {
    setClosing(true);
  }, []);

  useEffect(() => {
    if (!closing) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const t = window.setTimeout(onClose, reduce ? 0 : CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing, onClose]);

  // Close on Escape and lock background scrolling while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [requestClose]);

  return (
    <div
      className={`modal-backdrop user-modal-backdrop${closing ? " is-closing" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        className="modal user-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-modal-title"
      >
        <header className="modal-head">
          <div className="user-head">
            <span className="user-avatar" aria-hidden="true">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="user-id">
              <h2 id="user-modal-title" className="user-name" dir="auto">
                {user.name}
              </h2>
              <span className="user-email">{user.email}</span>
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={requestClose}
            aria-label="Close"
            autoFocus
          >
            ✕
          </button>
        </header>

        <div className="modal-body">
          <dl className="user-stats">
            <div>
              <dt>Joined</dt>
              <dd>{fmtDate(user.joinedAt)}</dd>
            </div>
            <div>
              <dt>Courses</dt>
              <dd>{user.purchases.length}</dd>
            </div>
            <div>
              <dt>Spent</dt>
              <dd>{fmtMoney(totalSpent(user))}</dd>
            </div>
          </dl>

          <h3 className="user-courses-title">Courses bought</h3>

          {user.purchases.length ? (
            <ul className="user-courses">
              {user.purchases.map((p) => (
                <li key={p.title} className="user-course">
                  <div className="user-course-info">
                    <span className="user-course-title" dir="auto">
                      {p.title}
                    </span>
                    <span className="user-course-meta">
                      Bought {fmtDate(p.purchasedAt)} · {fmtMoney(p.price)}
                    </span>
                  </div>
                  <div
                    className="user-progress"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={p.progress}
                    aria-label={`${p.title} progress`}
                  >
                    <span className="user-progress-track">
                      <span
                        className="user-progress-fill"
                        style={{ width: `${p.progress}%` }}
                      />
                    </span>
                    <span className="user-progress-label">
                      {p.progress === 100 ? "Completed" : `${p.progress}%`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="user-empty">No courses bought yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = MOCK_USERS.find((u) => u.id === selectedId) ?? null;
  const closeDetails = useCallback(() => setSelectedId(null), []);

  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return MOCK_USERS;
    return MOCK_USERS.filter((u) => {
      const text = `${u.name} ${u.email}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [query]);

  return (
    <div className="users">
      <header className="app-header">
        <h1 className="app-title">Users</h1>
        <p className="app-subtitle">
          Everyone with an account. Select a user to see the courses they've
          bought.
        </p>
      </header>

      <p className="mock-note" role="note">
        Showing sample data. Real users will appear here once the server is
        connected.
      </p>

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

      <ul className="user-list">
        {filtered.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              className="user-row"
              onClick={() => setSelectedId(u.id)}
              aria-haspopup="dialog"
            >
              <span className="user-avatar" aria-hidden="true">
                {u.name.charAt(0).toUpperCase()}
              </span>
              <span className="user-id">
                <span className="user-name" dir="auto">
                  {u.name}
                </span>
                <span className="user-email">{u.email}</span>
              </span>
              <span className="user-row-meta">
                <span className="user-row-courses">
                  {coursesLabel(u.purchases.length)}
                </span>
                <span className="user-row-joined">
                  Joined {fmtDate(u.joinedAt)}
                </span>
              </span>
              <svg
                className="user-row-chevron"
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

      {!filtered.length && <p className="empty">No users match “{query}”.</p>}

      {selected && <UserDetails user={selected} onClose={closeDetails} />}
    </div>
  );
}
