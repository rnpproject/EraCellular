"use client";
import { useEffect, useState } from "react";
import { Loader, Progress } from "./loader";

export function NavigationProgress() {
  const [opening, setOpening] = useState<"loading" | "ready" | null>("loading");
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    // Keep every section visible by default. Animate only its first entry from below.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (
          entry.boundingClientRect.top > 0 &&
          !entry.target.matches(":focus-within")
        )
          entry.target.classList.add("eraSectionIn");
      }
    });
    const sections = document.querySelectorAll(
      ".catalog, .locations, .reviews, .feature.careers, .inside > article, .jobDescription section, .jobPage #form, footer .wrap",
    );
    for (const section of sections) {
      if (section.getBoundingClientRect().top >= window.innerHeight)
        observer.observe(section);
    }
    const stop = () => observer.disconnect();
    reduced.addEventListener("change", stop);
    return () => {
      stop();
      reduced.removeEventListener("change", stop);
    };
  }, []);
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const paint =
      performance.getEntriesByName("first-contentful-paint")[0]?.startTime ??
      performance.now();
    const delay = reduced ? 0 : Math.max(0, 500 - (performance.now() - paint));
    const ready = window.setTimeout(() => setOpening("ready"), delay);
    const done = window.setTimeout(
      () => setOpening(null),
      delay + (reduced ? 0 : 180),
    );
    return () => {
      window.clearTimeout(ready);
      window.clearTimeout(done);
    };
  }, []);
  useEffect(() => {
    let timeout: number;
    function reset() {
      window.clearTimeout(timeout);
      setLeaving(false);
    }
    function start(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self") ||
        link.origin !== location.origin ||
        (link.pathname === location.pathname && link.search === location.search)
      )
        return;
      window.clearTimeout(timeout);
      setLeaving(true);
      timeout = window.setTimeout(reset, 12000);
    }
    window.addEventListener("click", start);
    window.addEventListener("pageshow", reset);
    window.addEventListener("keydown", cancel);
    function cancel(e: KeyboardEvent) {
      if (e.key === "Escape") reset();
    }
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("click", start);
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("keydown", cancel);
    };
  }, []);
  if (opening)
    return (
      <div className="eraOpening" data-state={opening}>
        <Loader />
      </div>
    );
  return leaving ? (
    <>
      <Progress label="Membuka halaman" />
      <div className="eraTransition">
        <Loader />
      </div>
    </>
  ) : null;
}
