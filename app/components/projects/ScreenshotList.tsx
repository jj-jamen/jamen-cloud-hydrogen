import { useEffect, useRef } from "react";

import type { ScreenshotGroup } from "~/content/case-studies";
import { formWhenSeen } from "~/lib/hexagon-play";
import { storePicture } from "~/lib/store-picture";
import { useCurrentItem } from "~/lib/use-current-item";

import { screenshotPicture } from "./screenshot-picture";

const WIDTHS = [240, 360, 480, 720, 1080, 1440];

type ScreenshotListProps = {
  groups: readonly ScreenshotGroup[];
  /** The screenshot the large picture shows, counted through all groups. */
  current: number;
  onCurrent: (at: number) => void;
  onOpen: (at: number) => void;
};

/** Every screenshot with its caption: rows on wide screens, full pictures on narrow ones. */
export function ScreenshotList({ groups, current, onCurrent, onOpen }: ScreenshotListProps) {
  const ref = useRef<HTMLElement>(null);
  useCurrentItem(ref, ".jj-shot", onCurrent);

  useEffect(
    () => formWhenSeen(Array.from(ref.current?.querySelectorAll<HTMLElement>(".jj-shot button") ?? [])),
    [],
  );

  let count = 0;
  return (
    <section className="jj-section jj-section--ruled" aria-label="Screenshots" ref={ref}>
      {groups.map((group) => (
        <div key={group.heading} className="jj-shots">
          <h2 className="jj-title-l">{group.heading}</h2>
          <p>{group.text}</p>
          <ul role="list">
            {group.screens.map((screen) => {
              const at = count++;
              return (
                <li key={screen.file} className="jj-shot" data-current={at === current || undefined}>
                  <button type="button" onClick={() => onOpen(at)}>
                    <span className="jj-hidden">Enlarge: {screen.label}</span>
                    <img
                      {...storePicture(
                        screenshotPicture(screen),
                        "(min-width: 1080px) 17vw, 94vw",
                        WIDTHS,
                      )}
                    />
                  </button>
                  <p>{screen.caption}</p>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
