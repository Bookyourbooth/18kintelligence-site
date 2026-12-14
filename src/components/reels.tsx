"use client";

import { useEffect, useRef } from "react";
import type { Video } from "@/content";

/**
 * Real posts as muted loops, titled underneath like gallery labels (no words over the footage).
 * They play only while on screen; people who prefer reduced motion get the still posters.
 * Each tile opens the post on Instagram. A tile can also hold numbers from the post's Insights and
 * the screenshots behind them, in a dropdown under the title (outside the tile's link, so each opens on its own).
 */
export function Reels({ videos }: { videos: Video[] }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }),
      { threshold: 0.25 },
    );
    el.querySelectorAll("video").forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);

  return (
    <div className="reels" ref={box}>
      {videos.map((v) => (
        <div className="reel-item" key={v.href}>
          <a className="reel" href={v.href} target="_blank" rel="noopener noreferrer">
            <span className="reel-frame">
              <video src={v.src} poster={v.poster} muted loop playsInline preload="none" aria-hidden="true"></video>
            </span>
            <span className="reel-meta">{v.tag}</span>
            <h3>{v.title}</h3>
          </a>
          {v.stats?.length || v.receipts?.length ? (
            // Closed by default so every tile lines up; opens in place to show the numbers and the screenshots behind them.
            <details className="reel-more">
              <summary>See the numbers</summary>
              {v.stats?.length ? (
                <ul className="reel-stats">
                  {v.stats.map((s) => (
                    <li key={s.label}>
                      <b>{s.value}</b> {s.label}
                    </li>
                  ))}
                </ul>
              ) : null}
              {v.receipts?.length ? (
                <div className="reel-receipts">
                  {v.note ? <small>{v.note}</small> : null}
                  <div>
                    {v.receipts.map((r) => (
                      <a key={r.src} href={r.src} target="_blank" rel="noopener noreferrer">
                        <img src={r.src} alt={r.alt} width={585} height={1268} loading="lazy" decoding="async" />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </details>
          ) : null}
        </div>
      ))}
    </div>
  );
}
