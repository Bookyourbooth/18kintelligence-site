"use client";

/**
 * Phones and tablets: the header's section links in a popover, led by the free call, so booking is
 * one tap away from anywhere on the page. The popover closes itself on Esc or a tap outside; a link
 * closes it too. The call link opens the booking sheet (components/book-sheet).
 */
export function MobileMenu({ links, call }: { links: { label: string; href: string }[]; call: { label: string; href: string } }) {
  return (
    <>
      <button className="menu-btn" type="button" popoverTarget="menu">
        Menu
      </button>
      <nav
        id="menu"
        popover="auto"
        className="menu"
        aria-label="Sections"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) e.currentTarget.hidePopover();
        }}
      >
        <a className="btn au" href={call.href} target="_blank" rel="noopener noreferrer">
          {call.label}
        </a>
        {links.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ))}
      </nav>
    </>
  );
}
