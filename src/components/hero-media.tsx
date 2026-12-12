"use client";

import { useEffect, useRef } from "react";

/**
 * The first screen's one picture: Kwame looking into the lens, a clean clip with no words burned
 * in, because the call is with him. It plays muted while on screen; people who prefer reduced
 * motion get its still. On wide screens it fills the right of the hero and runs off the page edge.
 */
export function HeroMedia() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const v = box.current?.querySelector("video");
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <div className="hero-media" ref={box}>
      <video src="/journey/now.mp4" poster="/journey/now.jpg" muted loop playsInline preload="metadata" aria-hidden="true"></video>
    </div>
  );
}
