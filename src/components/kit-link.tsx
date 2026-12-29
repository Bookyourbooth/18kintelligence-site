"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * A link to the kit signup in the Learn section that also puts the cursor in its email field.
 * Without script, or once the form has been sent, it's a plain #join link.
 */
export function KitLink({ className, label, children }: { className?: string; label?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const field = document.getElementById("learn-email");
    if (!field) return;
    e.preventDefault();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    field.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    field.focus({ preventScroll: true });
  };
  return (
    <a className={className} href="#join" aria-label={label} onClick={onClick}>
      {children}
    </a>
  );
}
