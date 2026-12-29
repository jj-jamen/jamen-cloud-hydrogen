import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { BUNDLE_DISCOUNT, BUNDLE_ITEMS, BUNDLE_SIZE } from "~/content/home";

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const STEP = 24;

type Props = {
  picked: readonly string[];
  onPick: (picked: readonly string[]) => void;
  onClose: () => void;
};

/** The working version of the code sample, in a window that can be dragged around. */
export function BundleDemo({ picked, onPick, onClose }: Props) {
  const windowRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [added, setAdded] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    windowRef.current?.focus({ preventScroll: true });
  }, []);

  const move = (dx: number, dy: number) => {
    const box = windowRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = Math.min(Math.max(dx, 8 - box.left), window.innerWidth - 8 - box.right);
    const y = Math.min(Math.max(dy, 8 - box.top), window.innerHeight - 8 - box.bottom);
    setOffset((now) => ({ x: now.x + x, y: now.y + y }));
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    move(event.clientX - drag.current.x, event.clientY - drag.current.y);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const onArrow = (event: KeyboardEvent) => {
    const by = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[
      event.key
    ];
    if (!by) return;
    event.preventDefault();
    move(by[0] ?? 0, by[1] ?? 0);
  };

  const items = BUNDLE_ITEMS.filter((item) => picked.includes(item.id));
  const left = BUNDLE_SIZE - items.length;
  const full = items.reduce((sum, item) => sum + item.price, 0);
  const total = left === 0 ? full * (1 - BUNDLE_DISCOUNT) : full;

  const toggle = (id: string) => {
    setAdded(false);
    onPick(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
  };

  return (
    <div
      ref={windowRef}
      id="jj-demo"
      className="jj-demo"
      role="dialog"
      aria-labelledby="jj-demo-title"
      tabIndex={-1}
      style={{ translate: `${offset.x}px ${offset.y}px` }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="jj-demo__bar">
        <button
          type="button"
          className="jj-demo__grip"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={onArrow}
        >
          <svg viewBox="0 0 8 14" width="8" height="14" fill="currentColor" aria-hidden="true">
            <path d="M1 1h2v2H1zM5 1h2v2H5zM1 6h2v2H1zM5 6h2v2H5zM1 11h2v2H1zM5 11h2v2H5z" />
          </svg>
          <span id="jj-demo-title">Bundle builder</span>
          <span className="jj-hidden">. Drag, or use the arrow keys, to move this window</span>
        </button>
        <button type="button" className="jj-icon-button" onClick={onClose}>
          <span className="jj-hidden">Close the demo</span>
          <svg viewBox="0 0 16 16" width="14" height="14" stroke="currentColor" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>
      </div>

      <fieldset className="jj-demo__items">
        <legend>
          Pick {BUNDLE_SIZE} coffees, save {BUNDLE_DISCOUNT * 100}%
        </legend>
        {BUNDLE_ITEMS.map((item) => {
          const checked = picked.includes(item.id);
          return (
            <label key={item.id} className="jj-demo__item">
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && left === 0}
                onChange={() => toggle(item.id)}
              />
              <span>{item.name}</span>
              <span className="jj-demo__price">{peso.format(item.price)}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="jj-demo__foot">
        <p className="jj-demo__total">
          Total{" "}
          <span>
            {left === 0 ? <s>{peso.format(full)}</s> : null} {peso.format(total)}
          </span>
        </p>
        <button type="button" className="jj-button" disabled={left !== 0} onClick={() => setAdded(true)}>
          {left > 0 ? `Pick ${left} more` : "Add bundle"}
        </button>
        <p className="jj-demo__note" role="status">
          {added ? "Added. On a real store, it would now be in the cart." : "A demo. Nothing is charged."}
        </p>
      </div>
    </div>
  );
}
