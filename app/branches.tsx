"use client";
import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowUpRight,
  Search,
  Map as MapIcon,
  Navigation,
  Clock3,
  Image as Photo,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { phone, Row, hours } from "../lib/data";

function destination(b: Row) {
  return b.geo ? b.geo.latitude + "," + b.geo.longitude : b.address;
}
const number = (n: number) => String(n).padStart(2, "0");

function Slider({ items }: { items: Row[] }) {
  const [index, select] = useState(0);
  const [map, showMap] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [ref, api] = useEmblaCarousel({
    loop: true,
    duration: 30,
    breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } },
  });
  useEffect(() => {
    if (!api) return;
    const update = () => {
      select(api.selectedScrollSnap());
    };
    api.on("select", update);
    return () => {
      api.off("select", update);
    };
  }, [api]);
  useEffect(() => {
    const row = rail.current;
    const item = row?.children[index] as HTMLElement | undefined;
    if (row && item)
      row.scrollTo({
        left: item.offsetLeft + (item.offsetWidth - row.clientWidth) / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [index]);
  const active = items[index];
  const place = destination(active);
  const multiple = items.length > 1;
  return (
    <div
      id="branchDetail"
      role="region"
      aria-roledescription="karusel"
      aria-label="Daftar cabang"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          api?.scrollPrev();
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          api?.scrollNext();
        }
      }}
    >
      {multiple && (
        <div className="branchControls">
          <button
            aria-label="Cabang sebelumnya"
            onClick={() => api?.scrollPrev()}
          >
            <ArrowLeft size={20} />
          </button>
          <div className="branchRail" ref={rail}>
            {items.map((b, i) => (
              <button
                key={b.id}
                aria-label={b.name}
                aria-pressed={i === index}
                onClick={() => api?.scrollTo(i)}
              >
                {number(Number(b.id))}
              </button>
            ))}
          </div>
          <button
            aria-label="Cabang berikutnya"
            onClick={() => api?.scrollNext()}
          >
            <ArrowRight size={20} />
          </button>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {active.name}
      </span>
      <div className="branchBody">
        <div
          className="branchMedia"
          onTouchStart={(e) => {
            const t = e.touches[0];
            start.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!start.current) return;
            const t = e.changedTouches[0],
              dx = t.clientX - start.current.x,
              dy = t.clientY - start.current.y;
            start.current = null;
            if (Math.abs(dx) > Math.max(40, Math.abs(dy)))
              dx < 0 ? api?.scrollNext() : api?.scrollPrev();
          }}
        >
          {map && place ? (
            <iframe
              key={active.id}
              title={"Peta " + active.name}
              src={
                "https://maps.google.com/maps?q=" +
                encodeURIComponent(place) +
                "&z=17&output=embed"
              }
            />
          ) : (
            <img
              draggable={false}
              src="/gerai-era-cellular-dan-era-flasher.webp"
              loading="lazy"
              alt="Gerai Era Cellular dan Era Flasher"
            />
          )}
        </div>
        <div className="branchViewport" ref={ref}>
          <div className="branchTrack">
            {items.map((b, i) => {
              const point = destination(b);
              const url = point
                ? "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(point)
                : b.maps;
              return (
                <div
                  className="branchSlide"
                  key={b.id}
                  inert={i !== index}
                  role="group"
                  aria-label={i + 1 + " dari " + items.length}
                >
                  <div className="branchInfo">
                    <h3 className="branchName">{b.name}</h3>
                    {b.address && <p>{b.address}</p>}
                    <p className="branchHours">
                      <Clock3 size={18} />
                      Setiap hari, {hours}
                    </p>
                    <div className="branchLinks">
                      <a
                        className="plain directions"
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Navigation />
                        {point ? "Petunjuk arah" : "Buka Google Maps"}
                      </a>
                      {b.maps && point && (
                        <a
                          className="plain"
                          href={b.maps}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Ulasan Google <ArrowUpRight />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {place && (
          <button
            className="mapToggle"
            onClick={() => showMap(!map)}
            aria-expanded={map}
          >
            {map ? <Photo size={16} /> : <MapIcon size={16} />}{" "}
            {map ? "Tutup peta" : "Lihat peta"}
          </button>
        )}
      </div>
    </div>
  );
}
export function Branches({ branches }: { branches: Row[] }) {
  const [query, search] = useState("");
  const filtered = branches.filter((b) =>
    (b.name + " " + b.address)
      .toLocaleLowerCase("id-ID")
      .includes(query.trim().toLocaleLowerCase("id-ID")),
  );
  return (
    <section
      id="lokasi"
      className="wrap locations"
      aria-labelledby="locationTitle"
    >
      <div className="branchHead">
        <h2 id="locationTitle">Lokasi cabang</h2>
        {branches.length > 1 && (
          <label className="branchSearch">
            <Search size={19} />
            <input
              type="search"
              aria-label="Cari nama cabang atau alamat"
              placeholder="Cari cabang atau alamat"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
      </div>
      {filtered.length ? (
        <Slider items={filtered} key={filtered.map((b) => b.id).join(",")} />
      ) : (
        <div role="status">
          <p>
            {query
              ? "Cabang tidak ditemukan. Coba nama atau alamat lain."
              : "Hubungi kami untuk informasi lokasi cabang."}
          </p>
          {query ? (
            <button className="plain" onClick={() => search("")}>
              Tampilkan semua cabang
            </button>
          ) : (
            <a href={"tel:+" + phone}>0821 1160 6070</a>
          )}
        </div>
      )}
    </section>
  );
}
