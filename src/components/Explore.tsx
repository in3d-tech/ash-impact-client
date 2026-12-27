import { useCallback, useEffect, useMemo, useState } from "react";
import type { LibraryData } from "../hooks/useLibrary";
import { useShop } from "../hooks/useShop";
import { usePrices } from "../context/PricesContext";
import { buildCourses, fmtNum, toCartItem } from "./shop/courseData";
import type { CourseStats } from "./shop/courseData";
import ShopCourseDialog from "./shop/ShopCourseDialog";
import {
  CartIcon,
  CheckIcon,
  HeartIcon,
  LikeButton,
  Stars,
} from "./shop/ShopBits";

interface Props {
  lib: LibraryData;
  error: string | null;
  onRefresh: () => void;
}

type SortKey = "popular" | "rating" | "price-asc" | "price-desc" | "title";
const SORTS: { id: SortKey; label: string }[] = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Highest rated" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "title", label: "A–Z" },
];
const COMPARE: Record<SortKey, (a: CourseStats, b: CourseStats) => number> = {
  popular: (a, b) => b.purchases - a.purchases,
  rating: (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount,
  "price-asc": (a, b) => a.price - b.price || b.purchases - a.purchases,
  "price-desc": (a, b) => b.price - a.price || b.purchases - a.purchases,
  title: (a, b) => a.title.localeCompare(b.title),
};

export default function Explore({ lib, error, onRefresh }: Props) {
  const shop = useShop();
  const { priceLabel, baseAmount, loading, error: priceError } = usePrices();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all"); // "all" or a folder id
  const [sort, setSort] = useState<SortKey>("popular");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  // "Purchased" chip: only courses this user owns
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeDetails = useCallback(() => setSelectedKey(null), []);

  const courses = useMemo(
    () =>
      buildCourses(lib.videos, lib.folders, (key) => {
        const cents = baseAmount(key);
        return cents === undefined ? undefined : cents / 100;
      }),
    [lib.videos, lib.folders, baseAmount],
  );

  // Top 3 sellers get a "Bestseller" badge (only once there are a few courses)
  const bestsellers = useMemo(() => {
    if (courses.length < 4) return new Set<string>();
    return new Set(
      [...courses]
        .sort(COMPARE.popular)
        .slice(0, 3)
        .map((c) => c.key),
    );
  }, [courses]);

  // Category chips: folders that have at least one course
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of courses) {
      if (!c.folder) continue;
      const id = String(c.folder.id);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return lib.folders
      .filter((f) => counts.has(String(f.id)))
      .map((f) => ({
        id: String(f.id),
        name: f.name,
        color: f.color,
        count: counts.get(String(f.id))!,
      }));
  }, [courses, lib.folders]);

  const activeCategory = categories.find((c) => c.id === category) ?? null;
  // Liked and Purchased are mutually exclusive; Liked wins if both are set
  const likedOnly = shop.likedOnly;
  const purchasedOnly = ownedOnly && !likedOnly;
  const { isLiked, isOwned } = shop;

  // Filter by liked / purchased / category, then by search (every word must match), then sort
  const visible = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return courses
      .filter((c) => {
        if (likedOnly) {
          if (!isLiked(c.key)) return false;
        } else if (purchasedOnly) {
          if (!isOwned(c.key)) return false;
        } else if (
          activeCategory &&
          String(c.folder?.id) !== activeCategory.id
        ) {
          return false;
        }
        const text = `${c.title} ${c.folder?.name ?? ""}`.toLowerCase();
        return terms.every((t) => text.includes(t));
      })
      .sort(COMPARE[sort]);
  }, [
    courses,
    query,
    sort,
    likedOnly,
    purchasedOnly,
    isLiked,
    isOwned,
    activeCategory,
  ]);

  const selected = courses.find((c) => c.key === selectedKey) ?? null;

  // "More in this category" for the details dialog (falls back to top rated)
  const related = useMemo(() => {
    if (!selected) return { label: "", list: [] as CourseStats[] };
    const others = courses.filter((c) => c.key !== selected.key);
    const same = selected.folder
      ? others.filter((c) => c.folder?.id === selected.folder!.id)
      : [];
    const list = (same.length ? same : others).sort(COMPARE.rating).slice(0, 3);
    return {
      label: same.length
        ? `More in ${selected.folder!.name}`
        : "You might also like",
      list,
    };
  }, [courses, selected]);

  // Hide the "added to cart" toast after a few seconds
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const quickAdd = (c: CourseStats) => {
    shop.addToCart(toCartItem(c));
    setToast(c.title);
  };

  const pickCategory = (id: string) => {
    shop.setLikedOnly(false);
    setOwnedOnly(false);
    setCategory(id);
  };

  const heading = likedOnly
    ? "Liked courses"
    : purchasedOnly
      ? "Purchased courses"
      : query
      ? "Results"
      : (activeCategory?.name ?? "All courses");

  return (
    <div className="explore">
      <header className="app-header">
        <h1 className="app-title">Explore courses</h1>
        <p className="app-subtitle">
          Find the right training for your team. Select a course to see the
          details.
        </p>
      </header>

      <p className="mock-note" role="note">
        Ratings, learner counts and other numbers are sample data. Prices come
        from Paddle.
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

      {courses.length > 0 && (
        <div className="shop-chips" role="group" aria-label="Filter courses">
          <button
            type="button"
            className="shop-chip"
            aria-pressed={!likedOnly && !purchasedOnly && !activeCategory}
            onClick={() => pickCategory("all")}
          >
            All <span className="shop-chip-count">{courses.length}</span>
          </button>
          <button
            type="button"
            className="shop-chip"
            aria-pressed={likedOnly}
            onClick={() => {
              setOwnedOnly(false);
              shop.setLikedOnly(!likedOnly);
            }}
          >
            <HeartIcon size={14} filled={likedOnly} />
            Liked <span className="shop-chip-count">{shop.liked.length}</span>
          </button>
          <button
            type="button"
            className="shop-chip"
            aria-pressed={purchasedOnly}
            onClick={() => {
              shop.setLikedOnly(false);
              setOwnedOnly(!purchasedOnly);
            }}
          >
            <CheckIcon size={14} />
            Purchased{" "}
            <span className="shop-chip-count">{shop.courses.length}</span>
          </button>
          {categories.map((c, idx: number) => {
            if (idx > 1) return null;
            return (
              <button
                key={c.id}
                type="button"
                className="shop-chip"
                aria-pressed={
                  !likedOnly && !purchasedOnly && activeCategory?.id === c.id
                }
                onClick={() => pickCategory(c.id)}
              >
                <span
                  className="folder-dot"
                  style={{ background: c.color }}
                  aria-hidden="true"
                />
                <span dir="auto">{c.name}</span>
                <span className="shop-chip-count">{c.count}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="section-head">
        <h2>
          <span dir="auto">{heading}</span>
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

      {priceError && <p className="error">{priceError}</p>}

      {/* A like / cart change the server rejected (it has been undone) */}
      {shop.error && !shop.cartOpen && (
        <p className="error" role="alert">
          {shop.error}{" "}
          <button type="button" className="link-btn" onClick={shop.clearError}>
            Dismiss
          </button>
        </p>
      )}

      <ul className="shop-grid">
        {visible.map((c) => {
          const owned = shop.isOwned(c.key);
          const inCart = shop.inCart(c.key);
          const price = priceLabel(c.key); // null = not for sale (yet)
          return (
            <li key={c.key}>
              <article className={`shop-card${owned ? " is-owned" : ""}`}>
                <button
                  type="button"
                  className="shop-card-main"
                  onClick={() => setSelectedKey(c.key)}
                  aria-haspopup="dialog"
                >
                  <span className="shop-thumb">
                    {c.video.thumbnail_url && (
                      <img src={c.video.thumbnail_url} alt="" loading="lazy" />
                    )}
                    <span className="shop-badges">
                      {owned ? (
                        <span className="shop-badge is-owned">Owned</span>
                      ) : (
                        bestsellers.has(c.key) && (
                          <span className="shop-badge">Bestseller</span>
                        )
                      )}
                    </span>
                    <span className="shop-length">{c.lengthMinutes} min</span>
                  </span>
                  <span className="shop-card-body">
                    {c.folder && (
                      <span className="card-meta" dir="auto">
                        <span
                          className="folder-dot"
                          style={{ background: c.folder.color }}
                          aria-hidden="true"
                        />
                        {c.folder.name}
                      </span>
                    )}
                    <span className="shop-card-title" dir="auto">
                      {c.title}
                    </span>
                    <span className="shop-rating">
                      <strong>{c.rating.toFixed(1)}</strong>
                      <Stars rating={c.rating} />
                      <span className="shop-rating-count">
                        ({fmtNum(c.ratingCount)})
                      </span>
                    </span>
                    <span className="shop-price">
                      {owned
                        ? "In your courses"
                        : (price ?? (loading ? "…" : "Not for sale yet"))}
                    </span>
                  </span>
                </button>

                <LikeButton
                  courseKey={c.key}
                  title={c.title}
                  className="shop-like"
                />

                {!owned && (price || inCart) && (
                  <button
                    type="button"
                    className={`shop-quick-add${inCart ? " is-in-cart" : ""}`}
                    onClick={() => (inCart ? shop.openCart() : quickAdd(c))}
                    aria-label={
                      inCart
                        ? `${c.title} is in your cart. View cart`
                        : `Add ${c.title} to cart`
                    }
                  >
                    {inCart ? <CheckIcon size={14} /> : <CartIcon size={14} />}
                    {inCart ? "In cart" : "Add"}
                  </button>
                )}
              </article>
            </li>
          );
        })}
      </ul>

      {!courses.length && <p className="empty">No courses yet.</p>}
      {!!courses.length && !visible.length && (
        <p className="empty">
          {likedOnly && !shop.liked.length
            ? "You haven't liked any courses yet. Tap the heart on a course to save it here."
            : purchasedOnly && !shop.courses.length
              ? "You haven't bought any courses yet. Courses you buy will show up here."
              : query
              ? `No courses match “${query}”.`
              : "No courses here yet."}
        </p>
      )}

      {selected && (
        <ShopCourseDialog
          course={selected}
          isBestseller={bestsellers.has(selected.key)}
          related={related.list}
          relatedLabel={related.label}
          onSelect={setSelectedKey}
          onClose={closeDetails}
        />
      )}

      {toast && (
        <div className="shop-toast" role="status">
          <CheckIcon />
          <span className="shop-toast-text" dir="auto">
            Added “{toast}” to your cart
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setToast(null);
              shop.openCart();
            }}
          >
            View cart
          </button>
        </div>
      )}
    </div>
  );
}
