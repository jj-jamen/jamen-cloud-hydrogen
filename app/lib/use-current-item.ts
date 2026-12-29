import { type RefObject, useEffect } from "react";

import { itemAtLine } from "./reading-line";

/**
 * Tells which item of a list is current: the one under the pointer, or else the one with the
 * keyboard's focus, or else the one reached by scrolling. It is -1 above the list.
 */
export function useCurrentItem(
  area: RefObject<HTMLElement | null>,
  selector: string,
  onCurrent: (at: number) => void,
) {
  useEffect(() => {
    const list = area.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>(selector));
    const canHover = window.matchMedia("(hover: hover)");

    let frame = 0;
    const choose = () => {
      frame = 0;
      const pointed = canHover.matches ? items.findIndex((item) => item.matches(":hover")) : -1;
      if (pointed >= 0) return onCurrent(pointed);
      const focused = items.findIndex((item) => item.querySelector(":focus-visible"));
      if (focused >= 0) return onCurrent(focused);
      const { scrollY, innerHeight } = window;
      const edges = items.map((item) => item.getBoundingClientRect().top + scrollY);
      edges.push((items.at(-1)?.getBoundingClientRect().bottom ?? 0) + scrollY);
      onCurrent(itemAtLine({ scrolled: scrollY, view: innerHeight, edges }));
    };
    const later = () => {
      frame ||= requestAnimationFrame(choose);
    };
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    list.addEventListener("pointerover", later);
    list.addEventListener("pointerleave", later);
    list.addEventListener("focusin", later);
    list.addEventListener("focusout", later);
    later();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      list.removeEventListener("pointerover", later);
      list.removeEventListener("pointerleave", later);
      list.removeEventListener("focusin", later);
      list.removeEventListener("focusout", later);
    };
  }, [area, selector, onCurrent]);
}
