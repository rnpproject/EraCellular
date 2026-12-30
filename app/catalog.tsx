"use client";
import { useState, useEffect } from "react";
import { ArrowRight, ChevronUp, X } from "lucide-react";
import type { Row } from "../lib/data";

function SymbolArt({ id }: { id: string }) {
  const gold = "#f8cb52";
  const art: Record<string, React.ReactNode> = {
    data: (
      <>
        <rect x="9" y="6" width="29" height="51" rx="6" fill="white" />
        <path d="M19 11h9M21 51h5" />
        <path
          d="M15 41v-6h4v6zm8 0V30h4v11zm8 0V24h4v17z"
          stroke="none"
          fill={gold}
        />
        <path
          d="M32 14q12-11 25 0m-20 6q7-7 15 0m-10 6q2.5-3 5 0"
          stroke="#a36b02"
          strokeWidth="4"
        />
      </>
    ),
    accessories: (
      <>
        <path d="M8 37V28a24 24 0 0 1 48 0v9M13 30v-2a19 19 0 0 1 38 0v2" />
        <path
          d="M15 29h4q4 0 4 4v17q0 4-4 4h-4Q6 54 6 42t9-13zm34 0h-4q-4 0-4 4v17q0 4 4 4h4q9 0 9-12t-9-13z"
          fill={gold}
        />
        <path d="M16 30v23M48 30v23" />
      </>
    ),
    voucher: (
      <g transform="rotate(-12 32 32)">
        <path
          d="M6 14h52v12a6 6 0 0 0 0 12v12H6V38a6 6 0 0 0 0-12z"
          fill="white"
        />
        <path d="M42 14h16v12a6 6 0 0 0 0 12v12H42z" fill={gold} />
        <path
          d="m24 21 3.4 6.8 7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.6-6.8 3.6 1.3-7.5L13 29l7.6-1.2Z"
          fill={gold}
          stroke="none"
        />
      </g>
    ),
    wallet: (
      <>
        <path d="m9 22 31-16q3-1 4 2l5 11z" fill={gold} />
        <path d="M9 23 46 12q4-1 5 2l2 8" fill="white" />
        <rect x="5" y="20" width="51" height="36" rx="6" fill="white" />
        <path d="M59 31H44a7 7 0 0 0 0 14h15Z" fill={gold} />
        <circle cx="45" cy="38" r="1.3" />
        <path d="M12 27h12" />
      </>
    ),
    bank: (
      <>
        <path d="M5 20 32 6l27 14v4H5z" fill={gold} />
        <circle cx="32" cy="17" r="2" fill="white" />
        <path d="M11 25v23m6-23v23m12-23v23m6-23v23m12-23v23m6-23v23M8 49h48v6H8zM4 56h56" />
      </>
    ),
    repair: (
      <>
        <rect x="9" y="5" width="31" height="52" rx="6" fill="white" />
        <path d="M20 10h9M22 51h5" />
        <path
          d="M54 22a12 12 0 0 1-13 16L29 50a5 5 0 0 1-7-7l12-12a12 12 0 0 1 16-13l-8 8 5 5z"
          fill={gold}
        />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      stroke="currentColor"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art[id] || (
        <path d="M5 18 32 5l27 13v28L32 59 5 46Zm0 0 27 13 27-13M32 31v28" />
      )}
    </svg>
  );
}
export function Catalog({ items }: { items: Row[] }) {
  const [selected, select] = useState("");
  useEffect(() => {
    function follow() {
      if (!location.hash.startsWith("#produk/")) return;
      const id = location.hash.slice(8);
      if (id !== "all" && !items.some((p) => p.id === id)) return;
      select(id);
      document.getElementById("produk")?.scrollIntoView();
      history.replaceState(
        null,
        "",
        location.pathname + location.search + "#produk",
      );
    }
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [items]);
  const visible = items.filter((p) => selected === "all" || selected === p.id);
  const expanded = selected === "all";
  function toggleList() {
    select(expanded ? "" : "all");
    if (window.matchMedia("(max-width: 910px)").matches) {
      document.getElementById("produk")?.scrollIntoView({ block: "start" });
    }
  }
  if (!items.length) return null;
  return (
    <section
      className={expanded ? "catalog catalogExpanded" : "catalog"}
      id="produk"
    >
      <div className="reviewhead">
        <h2>Produk & layanan</h2>
        <button
          type="button"
          className="plain"
          aria-expanded={expanded}
          onClick={toggleList}
        >
          {selected === "all" ? (
            <>
              Ringkas <ChevronUp />
            </>
          ) : (
            <>
              Lihat semua <ArrowRight />
            </>
          )}
        </button>
      </div>
      <div className="options">
        {items.map((p) => (
          <button
            key={p.id}
            aria-expanded={selected === p.id || selected === "all"}
            onClick={() => select(selected === p.id ? "" : p.id)}
          >
            <SymbolArt id={p.id} />
            {p.title}
            {p.promo && <strong>{p.promo}</strong>}
          </button>
        ))}
      </div>
      {visible.length > 0 && (
        <div className="productDetails" aria-live="polite">
          {visible.map((p) => (
            <div className="productEntry" key={p.id}>
              {expanded && <SymbolArt id={p.id} />}
              <div>
                <h3>{p.title}</h3>
                {expanded && p.promo && <strong>{p.promo}</strong>}
                <p>{p.description}</p>
              </div>
            </div>
          ))}
          <button
            aria-label="Tutup detail"
            className="dismiss"
            onClick={() => select("")}
          >
            <X size={20} />
          </button>
        </div>
      )}
    </section>
  );
}
