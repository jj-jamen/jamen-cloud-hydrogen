import { useEffect, useRef } from "react";

import { AUSTRALIA_DOTS, LAND_DOTS, MANILA, MAP_HEIGHT, MAP_WIDTH, US_DOTS } from "~/content/map-dots";

/** A dotted world map. Once, when it scrolls into view, a ripple runs out from Manila. */
export function DotMap() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const map = ref.current;
    if (!map) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        map.dataset.seen = "";
        watcher.disconnect();
      },
      { threshold: 0.6 },
    );
    watcher.observe(map);
    return () => watcher.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      className="jj-map"
      viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      role="img"
      aria-label="World map with Manila, Australia and the United States highlighted"
    >
      <mask id="jj-map-land" maskUnits="userSpaceOnUse" x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT}>
        <path d={LAND_DOTS} stroke="#fff" />
      </mask>
      <path className="jj-map__land" d={LAND_DOTS} />
      <path className="jj-map__lit" d={US_DOTS} />
      <path className="jj-map__lit" d={AUSTRALIA_DOTS} />
      <g mask="url(#jj-map-land)">
        <circle className="jj-map__ripple" cx={MANILA.x} cy={MANILA.y} r="100" pathLength="1" />
      </g>
      <circle className="jj-map__halo" cx={MANILA.x} cy={MANILA.y} r="8" />
      <circle className="jj-map__home" cx={MANILA.x} cy={MANILA.y} r="3.4" />
    </svg>
  );
}
