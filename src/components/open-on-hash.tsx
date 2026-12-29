"use client";

import { useEffect } from "react";

/**
 * Opens a closed dropdown (a details element) when the address or a link points at it, so a link such as
 * "#build-with-ai" from the story lands on that pack with its heading open. It looks at the target itself, a details
 * directly inside it, or the details it sits in.
 */
export function OpenOnHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      const d = el instanceof HTMLDetailsElement ? el : (el.querySelector(":scope > details") ?? el.closest("details"));
      if (!(d instanceof HTMLDetailsElement)) return;
      if (!d.open) d.open = true;
      // Something inside a dropdown has no place on the page until it opens. Some browsers open it themselves and then
      // lose the scroll, so always go there.
      if (d !== el && d.contains(el)) el.scrollIntoView({ behavior: "instant" });
    };
    open();
    // A click on a link to the hash already in the address fires no hashchange, so listen for those clicks too.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      if (a) requestAnimationFrame(open);
    };
    window.addEventListener("hashchange", open);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", open);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
