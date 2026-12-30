"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Quote, Star } from "lucide-react";
import "./customer-reviews.css";

type Review = {
  name: string;
  rating: string | number;
  comment: string;
  time?: number;
};

function ReviewCard({ review }: { review: Review }) {
  const quote = useRef<HTMLQuoteElement>(null);
  const [expanded, expand] = useState(false);
  const [long, markLong] = useState(false);
  useEffect(() => {
    const el = quote.current;
    if (!el || expanded) return;
    const observer = new ResizeObserver(() =>
      markLong(el.scrollHeight > el.clientHeight + 1),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded]);
  const date = review.time ? new Date(review.time) : null;
  return (
    <figure>
      <figcaption className="reviewBy">
        <span>{review.name}</span>
        <Quote size={25} strokeWidth={1.4} aria-hidden />
      </figcaption>
      <div className="reviewRating">
        <span role="img" aria-label={review.rating + " dari 5 bintang"}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              size={16}
              fill={n <= Number(review.rating) ? "currentColor" : "none"}
              aria-hidden
            />
          ))}
        </span>
        {date && (
          <time dateTime={date.toISOString()}>
            {date.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "Asia/Jakarta",
            })}
          </time>
        )}
      </div>
      <blockquote ref={quote} className={expanded ? "" : "reviewPreview"}>
        {review.comment}
      </blockquote>
      {long && (
        <button
          type="button"
          className="moreReview"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? "Ringkas" : "Baca selengkapnya"}
        </button>
      )}
    </figure>
  );
}

export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  const [size, setSize] = useState(3);
  const [first, setFirst] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const phone = matchMedia("(max-width: 680px)"),
      tablet = matchMedia("(max-width: 1000px)");
    const update = () => setSize(phone.matches ? 1 : tablet.matches ? 2 : 3);
    update();
    phone.addEventListener("change", update);
    tablet.addEventListener("change", update);
    return () => {
      phone.removeEventListener("change", update);
      tablet.removeEventListener("change", update);
    };
  }, []);
  const total = Math.ceil(reviews.length / size);
  const page = Math.min(total - 1, Math.floor(first / size));
  const start = page * size;
  const items = reviews.slice(start, start + size);
  const go = (next: number) =>
    setFirst(Math.max(0, Math.min(next, total - 1)) * size);
  const average =
    reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length;
  return (
    <div className="reviewGallery">
      <div className="score">
        <Star size={20} fill="currentColor" aria-hidden />
        <b>
          {average.toLocaleString("id-ID", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}{" "}
          dari 5
        </b>
        <span>Berdasarkan {reviews.length} ulasan</span>
      </div>
      <div
        className="customerCards"
        key={start}
        data-count={items.length}
        onTouchStart={(e) => {
          const finger = e.touches[0];
          touch.current =
            e.touches.length === 1
              ? { x: finger.clientX, y: finger.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          const initial = touch.current;
          touch.current = null;
          if (!initial || window.getSelection()?.toString()) return;
          const dx = e.changedTouches[0].clientX - initial.x,
            dy = e.changedTouches[0].clientY - initial.y;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
            go(page + (dx < 0 ? 1 : -1));
        }}
      >
        {items.map((r, i) => (
          <ReviewCard key={start + i} review={r} />
        ))}
      </div>
      {total > 1 && (
        <div className="reviewPager" role="group" aria-label="Navigasi ulasan">
          <button
            aria-label="Ulasan sebelumnya"
            disabled={!page}
            onClick={() => go(page - 1)}
          >
            <ArrowLeft size={18} />
          </button>
          <span aria-live="polite" aria-atomic="true">
            Halaman {page + 1} dari {total}
          </span>
          <button
            aria-label="Ulasan berikutnya"
            disabled={page === total - 1}
            onClick={() => go(page + 1)}
          >
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
