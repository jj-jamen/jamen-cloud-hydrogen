import { type CSSProperties, useEffect, useRef } from "react";

const REST = 500;
const HEAVIEST = 820;
const REACH = 170; // CSS pixels around the pointer.

type HeroTitleProps = { id: string; lines: string[]; as?: "h1" | "p" };

/**
 * The headline, letter by letter: the letters gain their weight one after the other when the page
 * opens, and those near the pointer grow heavier. Screen readers get the plain text.
 */
export function HeroTitle({ id, lines, as: Tag = "h1" }: HeroTitleProps) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useEffect(() => {
    const title = ref.current;
    const area = title?.closest("section");
    if (!title || !area) return;
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const letters = Array.from(title.querySelectorAll<HTMLElement>("[data-letter]"), (element) => ({
      element,
      x: 0,
      y: 0,
      weight: REST,
    }));

    let frame = 0;
    let last = 0;
    let pointer: { x: number; y: number } | null = null;

    // Letters move a little as their neighbours grow, so their places are taken at rest.
    const measure = () => {
      const box = title.getBoundingClientRect();
      for (const letter of letters) {
        const own = letter.element.getBoundingClientRect();
        letter.x = own.left + own.width / 2 - box.left;
        letter.y = own.top + own.height / 2 - box.top;
      }
    };
    const tick = (now: number) => {
      const ease = 1 - Math.exp((-Math.min(now - last, 100) / 1000) * 11);
      last = now;
      let busy = false;
      const box = pointer && title.getBoundingClientRect();
      for (const letter of letters) {
        let wanted = REST;
        if (pointer && box) {
          const away = Math.hypot(pointer.x - box.left - letter.x, pointer.y - box.top - letter.y) / REACH;
          wanted += (HEAVIEST - REST) * Math.max(0, 1 - away * away) ** 2;
        }
        if (Math.abs(wanted - letter.weight) < 1) {
          if (letter.weight === wanted) continue;
          letter.weight = wanted;
        } else {
          letter.weight += (wanted - letter.weight) * ease;
          busy = true;
        }
        letter.element.style.fontWeight = letter.weight === REST ? "" : letter.weight.toFixed(0);
      }
      frame = busy ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    };
    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch" || lessMotion.matches) return;
      if (!pointer && letters.every((letter) => letter.weight === REST)) measure();
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };
    area.addEventListener("pointermove", follow);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("pointermove", follow);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  let count = 0;
  return (
    <Tag id={id} ref={ref} className="jj-hero__title">
      <span className="jj-hidden">{lines.join(" ")}</span>
      {lines.map((line) => (
        <span key={line} className="jj-hero__line" aria-hidden="true">
          {Array.from(line, (letter, at) => (
            <span key={at} data-letter="" style={{ "--jj-order": count++ } as CSSProperties}>
              {letter}
            </span>
          ))}{" "}
        </span>
      ))}
    </Tag>
  );
}
