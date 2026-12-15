import type { CSSProperties } from "react";
import { useShop } from "../../hooks/useShop";
import { fmtNum } from "./courseData";

/* Small shared pieces for the shop: icons, star rating, like button */

export function HeartIcon({
  filled = false,
  size = 18,
}: {
  filled?: boolean;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19.5 12.6 12 20l-7.5-7.4A4.9 4.9 0 0 1 12 6.1a4.9 4.9 0 0 1 7.5 6.5Z" />
    </svg>
  );
}

export function CartIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="20" r="1.3" />
      <circle cx="18" cy="20" r="1.3" />
      <path d="M2.5 3h2.6l2.4 12.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.2L21 8H6" />
    </svg>
  );
}

export function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

export function PlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

// Five stars, partly filled to the rating (e.g. 4.3 fills 86%)
export function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="stars"
      style={{ "--rating": rating } as CSSProperties}
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      ★★★★★
    </span>
  );
}

/**
 * Heart toggle. Compact (icon only, for cards) by default;
 * pass `count` for the wide version with "Like · 123".
 */
export function LikeButton({
  courseKey,
  title,
  className = "",
  count,
}: {
  courseKey: string;
  title: string;
  className?: string;
  count?: number;
}) {
  const { isLiked, toggleLike } = useShop();
  const liked = isLiked(courseKey);
  const wide = count !== undefined;
  return (
    <button
      type="button"
      className={`like-btn${liked ? " is-liked" : ""} ${className}`}
      aria-pressed={liked}
      aria-label={
        wide ? undefined : liked ? `Unlike ${title}` : `Like ${title}`
      }
      title={liked ? "Remove from liked" : "Save to liked"}
      onClick={(e) => {
        e.stopPropagation();
        toggleLike(courseKey);
      }}
    >
      <HeartIcon filled={liked} />
      {wide && (
        <span>
          {liked ? "Liked" : "Like"} · {fmtNum(count + (liked ? 1 : 0))}
        </span>
      )}
    </button>
  );
}
