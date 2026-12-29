import { useEffect, useState } from "react";

import { EMAIL } from "~/content/home";

/** The dark box under a heading: one click copies the email address. */
export function CopyEmail() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 4000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
    } catch {
      // The browser refused. Opening a new email gets the same thing done.
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <div className="jj-copy">
      <button type="button" className="jj-copy__button" onClick={copy}>
        <span>
          Email <span className="jj-copy__mark">{EMAIL}</span>,{" "}
          <span className="jj-copy__line">
            {copied ? "copied. Paste it anywhere" : "then tell me what you need"}
          </span>
        </span>
        <span className="jj-hidden">. Copy the address</span>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">
          {copied ? (
            <path d="m3 8.5 3.2 3L13 4.5" strokeWidth="1.5" />
          ) : (
            <path d="M5.5 5.5h7v7h-7zM10.5 5.5v-2h-7v7h2" />
          )}
        </svg>
      </button>
      <p className="jj-hidden" role="status">
        {copied ? "Email address copied" : null}
      </p>
    </div>
  );
}
