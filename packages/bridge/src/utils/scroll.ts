/**
 * Scroll utility functions for dashboard navigation.
 * Handles smooth scrolling, viewport detection, and scroll containers.
 */

/**
 * Options for scroll operations.
 */
export interface ScrollOptions {
  /** Scroll behavior: smooth animation or instant jump */
  behavior?: 'smooth' | 'instant';
  /** Vertical alignment of element in viewport */
  block?: 'start' | 'center' | 'end' | 'nearest';
  /** Horizontal alignment of element in viewport */
  inline?: 'start' | 'center' | 'end' | 'nearest';
}

const DEFAULT_SCROLL_OPTIONS: Required<ScrollOptions> = {
  behavior: 'smooth',
  block: 'center',
  inline: 'nearest',
};

/**
 * Scroll an element into view.
 * Resolves when the scroll animation completes.
 *
 * @param selector - CSS selector for the element to scroll to
 * @param options - Scroll behavior options
 * @throws Error if element not found
 */
export async function scrollToElement(
  selector: string,
  options: ScrollOptions = {}
): Promise<void> {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Element not found: ${selector}`);
  }

  const mergedOptions = { ...DEFAULT_SCROLL_OPTIONS, ...options };

  // Use native scrollIntoView
  element.scrollIntoView({
    behavior: mergedOptions.behavior,
    block: mergedOptions.block,
    inline: mergedOptions.inline,
  });

  // Wait for scroll to complete (approximate for smooth scroll)
  if (mergedOptions.behavior === 'smooth') {
    await waitForScrollEnd();
  }
}

/**
 * Check if an element is fully within the viewport.
 *
 * @param element - The element to check
 * @returns true if the entire element is visible in the viewport
 */
export function isInViewport(element: Element): boolean {
  const rect = element.getBoundingClientRect();

  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= window.innerHeight &&
    rect.right <= window.innerWidth
  );
}

/**
 * Check if an element is partially visible in the viewport.
 *
 * @param element - The element to check
 * @returns true if any part of the element is visible
 */
export function isPartiallyInViewport(element: Element): boolean {
  const rect = element.getBoundingClientRect();

  return (
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

/**
 * Get the scrollable parent of an element.
 * Traverses up the DOM to find the first scrollable container.
 *
 * @param element - The element to start from
 * @returns The scrollable parent, or document.documentElement if none found
 */
export function getScrollParent(element: Element): Element {
  let parent = element.parentElement;

  while (parent) {
    const style = getComputedStyle(parent);
    const overflowY = style.overflowY;
    const overflowX = style.overflowX;

    const isScrollable =
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      parent.scrollHeight > parent.clientHeight;

    const isHorizontallyScrollable =
      (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'overlay') &&
      parent.scrollWidth > parent.clientWidth;

    if (isScrollable || isHorizontallyScrollable) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return document.documentElement;
}

/**
 * Scroll an element into view only if it's not already visible.
 *
 * @param element - The element to scroll to if needed
 * @param options - Scroll behavior options
 */
export async function scrollIntoViewIfNeeded(
  element: Element,
  options: ScrollOptions = {}
): Promise<void> {
  if (!isInViewport(element)) {
    const mergedOptions = { ...DEFAULT_SCROLL_OPTIONS, ...options };

    element.scrollIntoView({
      behavior: mergedOptions.behavior,
      block: mergedOptions.block,
      inline: mergedOptions.inline,
    });

    if (mergedOptions.behavior === 'smooth') {
      await waitForScrollEnd();
    }
  }
}

/**
 * Get the current scroll position of an element or the window.
 *
 * @param element - The element to get scroll position for, or undefined for window
 * @returns Object with x and y scroll positions
 */
export function getScrollPosition(element?: Element): { x: number; y: number } {
  if (element) {
    return {
      x: element.scrollLeft,
      y: element.scrollTop,
    };
  }

  return {
    x: window.scrollX,
    y: window.scrollY,
  };
}

/**
 * Scroll to a specific position.
 *
 * @param x - Horizontal scroll position
 * @param y - Vertical scroll position
 * @param options - Scroll behavior options
 */
export async function scrollTo(
  x: number,
  y: number,
  options: Pick<ScrollOptions, 'behavior'> = {}
): Promise<void> {
  const behavior = options.behavior ?? 'smooth';

  window.scrollTo({
    left: x,
    top: y,
    behavior,
  });

  if (behavior === 'smooth') {
    await waitForScrollEnd();
  }
}

/**
 * Scroll by a relative amount.
 *
 * @param deltaX - Horizontal scroll delta
 * @param deltaY - Vertical scroll delta
 * @param options - Scroll behavior options
 */
export async function scrollBy(
  deltaX: number,
  deltaY: number,
  options: Pick<ScrollOptions, 'behavior'> = {}
): Promise<void> {
  const behavior = options.behavior ?? 'smooth';

  window.scrollBy({
    left: deltaX,
    top: deltaY,
    behavior,
  });

  if (behavior === 'smooth') {
    await waitForScrollEnd();
  }
}

/**
 * Get the visible area of an element (portion within viewport).
 *
 * @param element - The element to measure
 * @returns Object with visible dimensions and ratios
 */
export function getVisibleArea(element: Element): {
  width: number;
  height: number;
  visibleWidth: number;
  visibleHeight: number;
  visibleRatio: number;
} {
  const rect = element.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  const visibleLeft = Math.max(0, rect.left);
  const visibleRight = Math.min(viewportWidth, rect.right);
  const visibleTop = Math.max(0, rect.top);
  const visibleBottom = Math.min(viewportHeight, rect.bottom);

  const visibleWidth = Math.max(0, visibleRight - visibleLeft);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);

  const totalArea = rect.width * rect.height;
  const visibleArea = visibleWidth * visibleHeight;
  const visibleRatio = totalArea > 0 ? visibleArea / totalArea : 0;

  return {
    width: rect.width,
    height: rect.height,
    visibleWidth,
    visibleHeight,
    visibleRatio,
  };
}

/**
 * Wait for scroll to end (no scroll events for a period).
 * Used internally to detect when smooth scrolling completes.
 *
 * @param timeout - Maximum time to wait in ms
 * @returns Promise that resolves when scrolling stops
 */
function waitForScrollEnd(timeout = 500): Promise<void> {
  return new Promise((resolve) => {
    let scrollTimer: ReturnType<typeof setTimeout>;
    let timeoutTimer: ReturnType<typeof setTimeout>;

    const onScroll = (): void => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        window.removeEventListener('scroll', onScroll, true);
        clearTimeout(timeoutTimer);
        resolve();
      }, 100);
    };

    // Set up scroll listener
    window.addEventListener('scroll', onScroll, true);

    // Trigger initial check
    onScroll();

    // Maximum wait time
    timeoutTimer = setTimeout(() => {
      window.removeEventListener('scroll', onScroll, true);
      clearTimeout(scrollTimer);
      resolve();
    }, timeout);
  });
}
