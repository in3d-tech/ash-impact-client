import { useEffect, useRef, useState } from "react";
import { useShop } from "../../hooks/useShop";
import { usePrices } from "../../context/PricesContext";
import SoftModal from "../SoftModal";
import { fmtNum, toCartItem } from "./courseData";
import type { CourseStats } from "./courseData";
import { CartIcon, CheckIcon, LikeButton, PlayIcon, Stars } from "./ShopBits";

type Props = {
  course: CourseStats;
  isBestseller: boolean;
  related: CourseStats[];
  relatedLabel: string;
  onSelect: (key: string) => void;
  onClose: () => void;
};

/** Course details in the shop: preview, what's included, price, cart and like. */
export default function ShopCourseDialog(props: Props) {
  const { course } = props;
  return (
    <SoftModal
      labelledBy="shop-modal-title"
      className="shop-modal"
      onClose={props.onClose}
      header={
        <div className="row-id">
          <h2 id="shop-modal-title" className="row-name" dir="auto">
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
            <span>{course.lengthMinutes} min</span>
          </span>
        </div>
      }
    >
      {/* Keyed so the preview resets when switching to a related course */}
      <CourseBody key={course.key} {...props} />
    </SoftModal>
  );
}

function CourseBody({
  course,
  isBestseller,
  related,
  relatedLabel,
  onSelect,
  onClose,
}: Props) {
  const shop = useShop();
  const { priceLabel, loading } = usePrices();
  const price = priceLabel(course.key); // null = not for sale (yet)
  // The server only sends the link to people who own the course (and admins)
  const playUrl = course.video.playUrl;
  const [playing, setPlaying] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const owned = shop.isOwned(course.key);
  const inCart = shop.inCart(course.key);
  const thisMonth = course.monthly[course.monthly.length - 1]?.value ?? 0;

  // Start at the top when opened (or when a related course is picked)
  useEffect(() => {
    const el = top.current;
    el?.closest(".modal-body")?.scrollTo({ top: 0 });
    el?.closest(".modal")?.scrollTo({ top: 0 });
  }, []);

  const goToCart = () => {
    onClose();
    shop.openCart();
  };
  const buyNow = () => {
    shop.addToCart(toCartItem(course));
    goToCart();
  };

  return (
    <div ref={top} className="shop-detail">
      <div className="shop-media">
        {playing && playUrl ? (
          <iframe
            title={course.title}
            src={playUrl}
            allow="microphone; camera; autoplay; fullscreen"
          />
        ) : (
          <>
            {course.video.thumbnail_url && (
              <img src={course.video.thumbnail_url} alt="" />
            )}
            {/* TODO: offer a preview here once the server has separate preview clips */}
            {playUrl && (
              <button
                type="button"
                className="shop-media-play"
                onClick={() => setPlaying(true)}
              >
                <span className="shop-media-play-icon">
                  <PlayIcon size={26} />
                </span>
                Watch now
              </button>
            )}
          </>
        )}
      </div>

      <div className="shop-detail-grid">
        <div className="shop-detail-main">
          <div className="shop-facts">
            <span className="shop-rating">
              <strong>{course.rating.toFixed(1)}</strong>
              <Stars rating={course.rating} />
              <span className="shop-rating-count">
                ({fmtNum(course.ratingCount)} ratings)
              </span>
            </span>
            <span>
              <strong>{fmtNum(course.purchases)}</strong> learners
            </span>
            {thisMonth > 0 && (
              <span>{fmtNum(thisMonth)} bought this month</span>
            )}
            {isBestseller && <span className="shop-badge">Bestseller</span>}
          </div>

          <h3 className="shop-subhead">What's included</h3>
          <ul className="shop-includes">
            <li>
              <CheckIcon />
              {course.lengthMinutes}-minute interactive video
            </li>
            <li>
              <CheckIcon />
              {course.decisionPoints} decision points with instant feedback
            </li>
            <li>
              <CheckIcon />
              Your progress is saved as you go
            </li>
          </ul>

          {related.length > 0 && (
            <>
              <h3 className="shop-subhead" dir="auto">
                {relatedLabel}
              </h3>
              <ul className="shop-related">
                {related.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      className="shop-related-btn"
                      onClick={() => onSelect(r.key)}
                    >
                      <span className="shop-related-thumb">
                        {r.video.thumbnail_url && (
                          <img
                            src={r.video.thumbnail_url}
                            alt=""
                            loading="lazy"
                          />
                        )}
                      </span>
                      <span className="shop-related-info">
                        <span className="shop-related-title" dir="auto">
                          {r.title}
                        </span>
                        <span className="shop-related-meta">
                          ★ {r.rating.toFixed(1)} · {r.lengthMinutes} min
                        </span>
                      </span>
                      <span className="shop-related-price">
                        {shop.isOwned(r.key) ? "Owned" : priceLabel(r.key)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <aside className="shop-buy" aria-label="Purchase">
          {owned ? (
            <>
              <p className="shop-owned">
                <CheckIcon /> You own this course
              </p>
              <button
                type="button"
                className="btn"
                disabled={!playUrl}
                onClick={() => setPlaying(true)}
              >
                <PlayIcon size={16} /> Watch now
              </button>
            </>
          ) : (
            <>
              <div className="shop-buy-price">
                {price ?? (loading ? "…" : "Not for sale yet")}
              </div>
              {inCart ? (
                <button type="button" className="btn" onClick={goToCart}>
                  <CheckIcon /> In cart · View cart
                </button>
              ) : (
                price && (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => shop.addToCart(toCartItem(course))}
                    >
                      <CartIcon /> Add to cart
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={buyNow}
                    >
                      Buy now
                    </button>
                  </>
                )
              )}
            </>
          )}
          <LikeButton
            courseKey={course.key}
            title={course.title}
            count={course.likes}
            className="like-wide"
          />
        </aside>
      </div>
    </div>
  );
}
