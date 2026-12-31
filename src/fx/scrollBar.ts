/** How long the bar stays after the last movement, in milliseconds. */
const STAY = 1000;

/**
 * Shows the scroll bar of a list while it moves, and for a moment when it opens or changes its size.
 * It is the `ref` of what has the class `scroller`, which draws the bar: with no more content than
 * fits, the browser has none.
 */
export function scrollBar(element: HTMLElement | null) {
  if (!element) return;

  let timer: ReturnType<typeof setTimeout>;

  const show = () => {
    element.dataset.scrolling = "";
    clearTimeout(timer);
    timer = setTimeout(() => delete element.dataset.scrolling, STAY);
  };

  // What is in a closed dialog has no size, so opening it counts too.
  const observer = new ResizeObserver(show);

  observer.observe(element);
  element.addEventListener("scroll", show, { passive: true });

  return () => {
    observer.disconnect();
    element.removeEventListener("scroll", show);
    clearTimeout(timer);
  };
}
