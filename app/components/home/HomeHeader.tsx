import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { NAV } from "~/content/home";

import { SiteLink } from "./SiteLink";
import { ThemeToggle } from "./ThemeToggle";

function Mark() {
  // The site's speech bubble with two closing braces that read as "jj".
  return (
    <svg className="jj-mark" viewBox="0 0 64 64" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 0H60a4 4 0 0 1 4 4V50a4 4 0 0 1-4 4H22L11 64V54H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z"
      />
      <g className="jj-mark__braces" fill="none" strokeWidth="6" strokeLinejoin="round">
        <path d="M12 20H18Q21 20 21 23V26.5Q21 32.5 27 32.5Q21 32.5 21 38.5V42Q21 45 18 45H12" />
        <path d="M34 20H40Q43 20 43 23V26.5Q43 32.5 49 32.5Q43 32.5 43 38.5V42Q43 45 40 45H34" />
      </g>
      <g className="jj-mark__dots">
        <rect x="18" y="7" width="6" height="6" rx="1" />
        <rect x="40" y="7" width="6" height="6" rx="1" />
      </g>
    </svg>
  );
}

function NavLinks() {
  return (
    <ul role="list">
      {NAV.map((link) => (
        <li key={link.label}>
          <SiteLink href={link.href}>
            {link.label}
            {link.external ? (
              <svg viewBox="0 0 8 8" width="7" height="7" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M1 7 6.5 1.5M2.5 1.5h4v4" />
              </svg>
            ) : null}
          </SiteLink>
        </li>
      ))}
    </ul>
  );
}

/** Sits on the colour. On narrower screens it stays at the top and turns solid before the headline reaches it. */
export function HomeHeader() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const headline = document.querySelector(".jj-hero__title");
    if (!headline) return;
    const watcher = new IntersectionObserver(([entry]) => setSolid((entry?.intersectionRatio ?? 1) < 0.99), {
      // Only the top edge counts: a headline cut off by the bottom of a short screen does not.
      rootMargin: "-64px 0px 100% 0px",
      threshold: 0.99,
    });
    watcher.observe(headline);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 640px)");
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      menuButton.current?.focus();
    };
    wide.addEventListener("change", close);
    document.addEventListener("keydown", onKey);
    return () => {
      wide.removeEventListener("change", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="jj-header" data-solid={solid || open || undefined}>
      <Link to="/" className="jj-header__home">
        <Mark />
        JJ Jamen
      </Link>
      <nav className="jj-header__nav" aria-label="Main">
        <NavLinks />
      </nav>
      <div className="jj-header__tools">
        <ThemeToggle />
        <button
          ref={menuButton}
          type="button"
          className="jj-icon-button jj-header__menu"
          aria-expanded={open}
          aria-controls="jj-menu"
          onClick={() => setOpen(!open)}
        >
          <span className="jj-hidden">Menu</span>
          <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" aria-hidden="true">
            <path d={open ? "m3 3 10 10M13 3 3 13" : "M1 5.5h14M1 10.5h14"} />
          </svg>
        </button>
      </div>
      <nav id="jj-menu" className="jj-header__panel" aria-label="Menu" hidden={!open}>
        <NavLinks />
      </nav>
    </header>
  );
}
