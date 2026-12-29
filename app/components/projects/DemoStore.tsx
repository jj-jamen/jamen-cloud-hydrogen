import { useId, useRef, useState } from "react";

import { DEMO_PASSWORD } from "~/content/projects";
import { copyBeforeLeaving } from "~/lib/copy-text";

/**
 * A button that opens a pop-up about a demo store. Shopify asks every visitor of a development
 * store for a password on a page of its own, so the link copies the password as it opens the store.
 */
export function DemoStore({ name, url }: { name: string; url: string }) {
  const id = useId();
  const link = useRef<HTMLAnchorElement>(null);
  const [copied, setCopied] = useState<boolean>();

  return (
    <>
      <button type="button" className="jj-button jj-button--quiet" popoverTarget={id}>
        View demo store<span className="jj-hidden">: {name}</span>
      </button>
      <div
        id={id}
        className="jj-visit"
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}-title`}
        onToggle={(event) => {
          if (event.newState === "open") link.current?.focus();
          else setCopied(undefined);
        }}
      >
        <button
          type="button"
          className="jj-icon-button jj-visit__close"
          popoverTarget={id}
          popoverTargetAction="hide"
        >
          <span className="jj-hidden">Close</span>
          <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>
        <p id={`${id}-title`}>
          You will be routed to <strong>{name}</strong>
        </p>
        <p className="jj-visit__password">
          Use password: <code>{DEMO_PASSWORD}</code>
        </p>
        <a
          ref={link}
          className="jj-button"
          href={url}
          target="_blank"
          rel="noopener"
          onClick={() => {
            void copyBeforeLeaving(DEMO_PASSWORD).then(setCopied);
          }}
        >
          Copy password and open store
          <span className="jj-hidden"> (opens in a new tab)</span>
        </a>
        <p className="jj-visit__status" role="status">
          {copied === undefined
            ? null
            : copied
              ? "Password copied. Paste it on the store’s password page."
              : "Copy the password above, then paste it on the store’s password page."}
        </p>
      </div>
    </>
  );
}
