/**
 * DOM utility functions for dashboard interaction.
 * These helpers provide safe, cross-browser DOM operations.
 */

/**
 * Wait for an element to appear in the DOM.
 * Uses MutationObserver for efficient detection.
 *
 * @param selector - CSS selector for the element
 * @param timeout - Maximum time to wait in ms (default: 5000)
 * @returns The found element
 * @throws Error if element not found within timeout
 */
export function waitForElement(
  selector: string,
  timeout = 5000
): Promise<Element> {
  return new Promise((resolve, reject) => {
    // Check if element already exists
    const existing = document.querySelector(selector);
    if (existing) {
      resolve(existing);
      return;
    }

    const timeoutId = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element not found: ${selector} (timeout: ${timeout}ms)`));
    }, timeout);

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        clearTimeout(timeoutId);
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  });
}

/**
 * Check if an element is visible in the viewport.
 * Considers display, visibility, opacity, and dimensions.
 *
 * @param element - The element to check
 * @returns true if the element is visible
 */
export function isVisible(element: Element): boolean {
  if (!(element instanceof HTMLElement)) {
    return false;
  }

  const style = getComputedStyle(element);

  // Check CSS visibility properties
  if (style.display === 'none') return false;
  if (style.visibility === 'hidden') return false;
  if (style.opacity === '0') return false;

  // Check dimensions
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  // Check if element is within viewport bounds (at least partially)
  const inViewport =
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth;

  return inViewport;
}

/**
 * Get the bounding rectangle of an element.
 * Returns a DOMRect with position and dimensions.
 *
 * @param element - The element to measure
 * @returns The element's bounding rectangle
 */
export function getElementRect(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

/**
 * Generate a unique CSS selector for an element.
 * Tries to use ID, then data attributes, then builds a path.
 *
 * @param element - The element to generate a selector for
 * @returns A CSS selector string that uniquely identifies the element
 */
export function generateSelector(element: Element): string {
  // If element has an ID, use it (most reliable)
  if (element.id) {
    return `#${CSS.escape(element.id)}`;
  }

  // Check for data-testid or data-id attributes
  const testId = element.getAttribute('data-testid');
  if (testId) {
    return `[data-testid="${CSS.escape(testId)}"]`;
  }

  const dataId = element.getAttribute('data-id');
  if (dataId) {
    return `[data-id="${CSS.escape(dataId)}"]`;
  }

  // Build a path from ancestors
  const path: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();

    // Add class names if present (limit to first 2 to avoid overly specific selectors)
    if (current.classList.length > 0) {
      const classes = Array.from(current.classList)
        .slice(0, 2)
        .map((c) => `.${CSS.escape(c)}`)
        .join('');
      selector += classes;
    }

    // Add nth-child if needed for uniqueness
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (child) => child.tagName === current!.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);
    current = current.parentElement;
  }

  return path.join(' > ');
}

/**
 * Find a label for an input element.
 * Checks for associated <label>, aria-label, placeholder, and nearby text.
 *
 * @param element - The input element to find a label for
 * @returns The label text, or undefined if not found
 */
export function findLabelFor(element: Element): string | undefined {
  // Check for associated <label> element via 'for' attribute
  if (element.id) {
    const label = document.querySelector(`label[for="${CSS.escape(element.id)}"]`);
    if (label?.textContent) {
      return label.textContent.trim();
    }
  }

  // Check if element is inside a <label>
  const parentLabel = element.closest('label');
  if (parentLabel?.textContent) {
    return parentLabel.textContent.trim();
  }

  // Check aria-label attribute
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel) {
    return ariaLabel;
  }

  // Check aria-labelledby attribute
  const ariaLabelledBy = element.getAttribute('aria-labelledby');
  if (ariaLabelledBy) {
    const labelElement = document.getElementById(ariaLabelledBy);
    if (labelElement?.textContent) {
      return labelElement.textContent.trim();
    }
  }

  // Check placeholder attribute (for inputs)
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (element.placeholder) {
      return element.placeholder;
    }
  }

  // Check title attribute
  const title = element.getAttribute('title');
  if (title) {
    return title;
  }

  return undefined;
}

/**
 * Safely query for a single element.
 * Returns null if selector is invalid or element not found.
 *
 * @param selector - CSS selector string
 * @returns The matched element or null
 */
export function querySelectorSafe(selector: string): Element | null {
  try {
    return document.querySelector(selector);
  } catch {
    // Invalid selector
    return null;
  }
}

/**
 * Safely query for multiple elements.
 * Returns empty array if selector is invalid.
 *
 * @param selector - CSS selector string
 * @returns Array of matched elements
 */
export function querySelectorAllSafe(selector: string): Element[] {
  try {
    return Array.from(document.querySelectorAll(selector));
  } catch {
    // Invalid selector
    return [];
  }
}

/**
 * Get the closest scrollable ancestor of an element.
 *
 * @param element - The element to start from
 * @returns The closest scrollable ancestor, or null if none found
 */
export function getScrollableAncestor(element: Element): Element | null {
  let current = element.parentElement;

  while (current) {
    const style = getComputedStyle(current);
    const overflowY = style.overflowY;
    const overflowX = style.overflowX;

    if (
      overflowY === 'auto' ||
      overflowY === 'scroll' ||
      overflowX === 'auto' ||
      overflowX === 'scroll'
    ) {
      // Check if actually scrollable (content exceeds container)
      if (
        current.scrollHeight > current.clientHeight ||
        current.scrollWidth > current.clientWidth
      ) {
        return current;
      }
    }

    current = current.parentElement;
  }

  return null;
}

/**
 * Check if an element matches a set of criteria.
 * Used for component filtering and searching.
 *
 * @param element - The element to check
 * @param criteria - Criteria to match against
 * @returns true if all criteria match
 */
export function matchesCriteria(
  element: Element,
  criteria: {
    tagName?: string;
    className?: string;
    hasAttribute?: string;
    textContains?: string;
  }
): boolean {
  if (criteria.tagName && element.tagName.toLowerCase() !== criteria.tagName.toLowerCase()) {
    return false;
  }

  if (criteria.className && !element.classList.contains(criteria.className)) {
    return false;
  }

  if (criteria.hasAttribute && !element.hasAttribute(criteria.hasAttribute)) {
    return false;
  }

  if (criteria.textContains) {
    const text = element.textContent?.toLowerCase() ?? '';
    if (!text.includes(criteria.textContains.toLowerCase())) {
      return false;
    }
  }

  return true;
}

/**
 * Extract text content from an element, excluding script and style content.
 *
 * @param element - The element to extract text from
 * @returns Clean text content
 */
export function getCleanTextContent(element: Element): string {
  // Clone element to avoid modifying the original
  const clone = element.cloneNode(true) as Element;

  // Remove script and style elements
  const scripts = clone.querySelectorAll('script, style');
  scripts.forEach((script) => script.remove());

  return (clone.textContent ?? '').trim().replace(/\s+/g, ' ');
}
