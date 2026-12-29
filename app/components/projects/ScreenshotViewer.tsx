import { type CSSProperties, type KeyboardEvent, useEffect, useRef } from "react";

import type { Screenshot } from "~/content/case-studies";
import { storePicture } from "~/lib/store-picture";

import { screenshotPicture } from "./screenshot-picture";

const WIDTHS = [720, 1080, 1600];

type ScreenshotViewerProps = {
  screens: readonly Screenshot[];
  /** The one to show, or nothing while the viewer is closed. */
  at: number | undefined;
  onMove: (at: number | undefined) => void;
};

/** Shows one screenshot as large as the window allows. The arrow keys go through the rest. */
export function ScreenshotViewer({ screens, at, onMove }: ScreenshotViewerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const open = at !== undefined;
  const screen = open ? screens[at] : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      next.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const move = (by: number) => {
    if (open) onMove((at + by + screens.length) % screens.length);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") move(1);
    if (event.key === "ArrowLeft") move(-1);
  };

  return (
    <dialog
      ref={ref}
      className="jj-viewer"
      aria-label="Screenshots"
      onClose={() => onMove(undefined)}
      onKeyDown={onKey}
      onClick={(event) => {
        // The empty space around the picture closes it.
        if (!(event.target as Element).closest("img, .jj-viewer__bar")) onMove(undefined);
      }}
    >
      {screen && open ? (
        <>
          <div key={screen.file} className="jj-viewer__view">
            <img
              {...storePicture(screenshotPicture(screen), "(max-width: 639px) 200vw, 100vw", WIDTHS)}
              loading="eager"
              alt={screen.label}
              style={
                {
                  "--jj-shape": screen.width / screen.height,
                  "--jj-real": `${screen.width}px`,
                } as CSSProperties
              }
            />
          </div>
          <div className="jj-viewer__bar">
            <p aria-live="polite">
              <span>
                {at + 1} of {screens.length}
              </span>
              {screen.caption}
            </p>
            <button type="button" className="jj-icon-button" onClick={() => move(-1)}>
              <span className="jj-hidden">Previous</span>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="M10.5 3 5.5 8l5 5" />
              </svg>
            </button>
            <button type="button" ref={next} className="jj-icon-button" onClick={() => move(1)}>
              <span className="jj-hidden">Next</span>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true">
                <path d="m5.5 3 5 5-5 5" />
              </svg>
            </button>
            <button type="button" className="jj-icon-button" onClick={() => onMove(undefined)}>
              <span className="jj-hidden">Close</span>
              <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" aria-hidden="true">
                <path d="m3 3 10 10M13 3 3 13" />
              </svg>
            </button>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
