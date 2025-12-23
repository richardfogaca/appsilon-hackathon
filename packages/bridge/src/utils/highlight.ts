/**
 * Highlight overlay utilities for visual element emphasis.
 * Provides pulse, outline, spotlight, arrow, and tooltip styles.
 */

import type { HighlightOptions, HighlightType } from '../protocol/types';

/**
 * Represents an active highlight overlay.
 */
export interface HighlightOverlay {
  /** The overlay element */
  element: HTMLElement;
  /** The target element being highlighted */
  target: Element;
  /** Applied highlight options */
  options: Required<HighlightOptions>;
  /** Cleanup function to remove the highlight */
  cleanup: () => void;
}

/** Default highlight options */
const DEFAULT_OPTIONS: Required<HighlightOptions> = {
  type: 'pulse',
  color: '#3b82f6',
  duration: 3000,
  label: '',
  labelPosition: 'top',
};

/** Unique ID prefix for highlight elements */
const HIGHLIGHT_ID_PREFIX = 'ai-highlight-';

/** Style element ID */
const STYLE_ELEMENT_ID = 'ai-highlight-styles';

/** Track all active highlights */
const activeHighlights: Set<HighlightOverlay> = new Set();

/** Flag to track if styles have been injected */
let stylesInjected = false;

/**
 * Create a highlight overlay on an element.
 *
 * @param element - The element to highlight
 * @param options - Visual styling options
 * @returns HighlightOverlay object with cleanup function
 */
export function createHighlight(
  element: Element,
  options: Partial<HighlightOptions> = {}
): HighlightOverlay {
  // Ensure styles are injected
  injectHighlightStyles();

  const mergedOptions: Required<HighlightOptions> = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const rect = element.getBoundingClientRect();
  const overlay = document.createElement('div');
  const id = `${HIGHLIGHT_ID_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  overlay.id = id;
  overlay.className = `ai-highlight ai-highlight--${mergedOptions.type}`;
  overlay.setAttribute('data-highlight-type', mergedOptions.type);
  overlay.setAttribute('role', 'presentation');
  overlay.setAttribute('aria-hidden', 'true');

  // Apply positioning
  overlay.style.cssText = `
    position: fixed;
    top: ${rect.top}px;
    left: ${rect.left}px;
    width: ${rect.width}px;
    height: ${rect.height}px;
    pointer-events: none;
    z-index: 10000;
    --highlight-color: ${mergedOptions.color};
  `;

  // Apply type-specific styles
  applyHighlightType(overlay, mergedOptions.type, mergedOptions.color);

  // Add label if provided
  if (mergedOptions.label) {
    const labelElement = createLabel(mergedOptions.label, mergedOptions.labelPosition);
    overlay.appendChild(labelElement);
  }

  document.body.appendChild(overlay);

  // Set up position tracking
  const positionObserver = createPositionObserver(overlay, element);

  // Set up auto-removal timer
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  if (mergedOptions.duration > 0) {
    timeoutId = setTimeout(() => {
      removeHighlight(highlightObj);
    }, mergedOptions.duration);
  }

  const cleanup = (): void => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    positionObserver.disconnect();
    overlay.remove();
    activeHighlights.delete(highlightObj);
  };

  const highlightObj: HighlightOverlay = {
    element: overlay,
    target: element,
    options: mergedOptions,
    cleanup,
  };

  activeHighlights.add(highlightObj);

  return highlightObj;
}

/**
 * Remove a specific highlight overlay.
 *
 * @param overlay - The highlight overlay to remove
 */
export function removeHighlight(overlay: HighlightOverlay): void {
  overlay.cleanup();
}

/**
 * Remove all active highlight overlays.
 */
export function removeAllHighlights(): void {
  for (const overlay of activeHighlights) {
    overlay.cleanup();
  }
  activeHighlights.clear();
}

/**
 * Update a highlight overlay's position to match its target.
 * Useful when the target element moves.
 *
 * @param overlay - The highlight overlay to update
 */
export function updateHighlightPosition(overlay: HighlightOverlay): void {
  const rect = overlay.target.getBoundingClientRect();
  overlay.element.style.top = `${rect.top}px`;
  overlay.element.style.left = `${rect.left}px`;
  overlay.element.style.width = `${rect.width}px`;
  overlay.element.style.height = `${rect.height}px`;
}

/**
 * Get all currently active highlights.
 *
 * @returns Array of active highlight overlays
 */
export function getActiveHighlights(): HighlightOverlay[] {
  return Array.from(activeHighlights);
}

/**
 * Check if an element has an active highlight.
 *
 * @param element - The element to check
 * @returns true if the element has an active highlight
 */
export function hasHighlight(element: Element): boolean {
  for (const overlay of activeHighlights) {
    if (overlay.target === element) {
      return true;
    }
  }
  return false;
}

/**
 * Get the highlight for a specific element.
 *
 * @param element - The element to get the highlight for
 * @returns The highlight overlay, or undefined if none
 */
export function getHighlightFor(element: Element): HighlightOverlay | undefined {
  for (const overlay of activeHighlights) {
    if (overlay.target === element) {
      return overlay;
    }
  }
  return undefined;
}

/**
 * Inject the highlight CSS styles into the document.
 * Safe to call multiple times; will only inject once.
 */
export function injectHighlightStyles(): void {
  if (stylesInjected) return;
  if (document.getElementById(STYLE_ELEMENT_ID)) {
    stylesInjected = true;
    return;
  }

  const styleElement = document.createElement('style');
  styleElement.id = STYLE_ELEMENT_ID;
  styleElement.textContent = HIGHLIGHT_CSS;
  document.head.appendChild(styleElement);
  stylesInjected = true;
}

/**
 * Remove the injected highlight styles.
 * Useful for cleanup when bridge is destroyed.
 */
export function removeHighlightStyles(): void {
  const styleElement = document.getElementById(STYLE_ELEMENT_ID);
  if (styleElement) {
    styleElement.remove();
    stylesInjected = false;
  }
}

// =============================================================================
// Internal helpers
// =============================================================================

function applyHighlightType(overlay: HTMLElement, type: HighlightType, color: string): void {
  switch (type) {
    case 'pulse':
      overlay.style.border = `3px solid ${color}`;
      overlay.style.borderRadius = '4px';
      overlay.style.boxShadow = `0 0 0 0 ${color}40`;
      break;

    case 'outline':
      overlay.style.border = `3px dashed ${color}`;
      overlay.style.borderRadius = '4px';
      break;

    case 'spotlight':
      overlay.style.boxShadow = `
        0 0 0 9999px rgba(0, 0, 0, 0.5),
        0 0 20px ${color}
      `;
      overlay.style.borderRadius = '4px';
      break;

    case 'arrow':
      // Arrow is created as a pseudo-element via CSS
      overlay.style.border = `3px solid ${color}`;
      overlay.style.borderRadius = '4px';
      break;

    case 'tooltip':
      overlay.style.border = `2px solid ${color}`;
      overlay.style.borderRadius = '4px';
      overlay.style.backgroundColor = `${color}10`;
      break;
  }
}

function createLabel(text: string, position: 'top' | 'bottom' | 'left' | 'right'): HTMLElement {
  const label = document.createElement('div');
  label.className = `ai-highlight-label ai-highlight-label--${position}`;
  label.textContent = text;
  return label;
}

function createPositionObserver(overlay: HTMLElement, target: Element): ResizeObserver {
  const updatePosition = (): void => {
    const rect = target.getBoundingClientRect();
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
  };

  // Update on scroll
  const scrollHandler = (): void => updatePosition();
  window.addEventListener('scroll', scrollHandler, true);

  // Update on resize
  const resizeObserver = new ResizeObserver(() => updatePosition());
  resizeObserver.observe(target);
  resizeObserver.observe(document.body);

  // Clean up scroll listener when observer disconnects
  const originalDisconnect = resizeObserver.disconnect.bind(resizeObserver);
  resizeObserver.disconnect = (): void => {
    window.removeEventListener('scroll', scrollHandler, true);
    originalDisconnect();
  };

  return resizeObserver;
}

// =============================================================================
// CSS Styles
// =============================================================================

const HIGHLIGHT_CSS = `
/* Base highlight styles */
.ai-highlight {
  box-sizing: border-box;
  transition: all 0.15s ease-out;
}

/* Pulse animation */
@keyframes ai-pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
    box-shadow: 0 0 0 0 var(--highlight-color, #3b82f6);
  }
  50% {
    opacity: 0.9;
    transform: scale(1.01);
    box-shadow: 0 0 0 8px transparent;
  }
}

.ai-highlight--pulse {
  animation: ai-pulse 1.5s ease-in-out infinite;
}

/* Outline style (no animation) */
.ai-highlight--outline {
  /* Dashed border applied inline */
}

/* Spotlight animation */
@keyframes ai-spotlight {
  0% {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 20px var(--highlight-color, #3b82f6);
  }
  50% {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.6), 0 0 30px var(--highlight-color, #3b82f6);
  }
  100% {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5), 0 0 20px var(--highlight-color, #3b82f6);
  }
}

.ai-highlight--spotlight {
  animation: ai-spotlight 2s ease-in-out infinite;
}

/* Arrow indicator */
.ai-highlight--arrow::before {
  content: '';
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 15px solid var(--highlight-color, #3b82f6);
  animation: ai-arrow-bounce 1s ease-in-out infinite;
}

@keyframes ai-arrow-bounce {
  0%, 100% {
    transform: translateX(-50%) translateY(0);
  }
  50% {
    transform: translateX(-50%) translateY(-5px);
  }
}

/* Tooltip style */
.ai-highlight--tooltip {
  /* Background applied inline */
}

/* Label styles */
.ai-highlight-label {
  position: absolute;
  padding: 4px 8px;
  background: var(--highlight-color, #3b82f6);
  color: white;
  font-size: 12px;
  font-family: system-ui, -apple-system, sans-serif;
  font-weight: 500;
  border-radius: 4px;
  white-space: nowrap;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  z-index: 1;
}

.ai-highlight-label--top {
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 8px;
}

.ai-highlight-label--bottom {
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 8px;
}

.ai-highlight-label--left {
  right: 100%;
  top: 50%;
  transform: translateY(-50%);
  margin-right: 8px;
}

.ai-highlight-label--right {
  left: 100%;
  top: 50%;
  transform: translateY(-50%);
  margin-left: 8px;
}
`;
