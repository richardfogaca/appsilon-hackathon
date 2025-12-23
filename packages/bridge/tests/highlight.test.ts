import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createHighlight,
  removeHighlight,
  removeAllHighlights,
  updateHighlightPosition,
  getActiveHighlights,
  hasHighlight,
  getHighlightFor,
  injectHighlightStyles,
  removeHighlightStyles,
} from '../src/utils/highlight';

describe('Highlight Utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    removeAllHighlights();
    removeHighlightStyles();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    removeAllHighlights();
    removeHighlightStyles();
  });

  describe('createHighlight', () => {
    it('should create highlight overlay element', () => {
      const target = document.createElement('div');
      target.id = 'target';
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 100,
        left: 100,
        bottom: 200,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);

      expect(overlay.element).toBeInstanceOf(HTMLElement);
      expect(overlay.target).toBe(target);
      expect(overlay.element.className).toContain('ai-highlight');
    });

    it('should apply pulse style by default', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);

      expect(overlay.element.className).toContain('ai-highlight--pulse');
      expect(overlay.options.type).toBe('pulse');
    });

    it('should apply outline style when specified', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target, { type: 'outline' });

      expect(overlay.element.className).toContain('ai-highlight--outline');
    });

    it('should apply spotlight style when specified', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target, { type: 'spotlight' });

      expect(overlay.element.className).toContain('ai-highlight--spotlight');
    });

    it('should use custom color', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target, { color: '#ff0000' });

      expect(overlay.options.color).toBe('#ff0000');
      expect(overlay.element.style.cssText).toContain('--highlight-color: #ff0000');
    });

    it('should add label when provided', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target, { label: 'Test Label' });

      const labelElement = overlay.element.querySelector('.ai-highlight-label');
      expect(labelElement).not.toBeNull();
      expect(labelElement?.textContent).toBe('Test Label');
    });

    it('should position label correctly', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target, {
        label: 'Test',
        labelPosition: 'bottom',
      });

      const labelElement = overlay.element.querySelector('.ai-highlight-label');
      expect(labelElement?.className).toContain('ai-highlight-label--bottom');
    });

    it('should track highlight in active list', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      expect(getActiveHighlights()).toHaveLength(0);

      const overlay = createHighlight(target);

      expect(getActiveHighlights()).toHaveLength(1);
      expect(getActiveHighlights()[0]).toBe(overlay);
    });

    it('should auto-remove after duration', async () => {
      vi.useFakeTimers();

      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      createHighlight(target, { duration: 1000 });

      expect(getActiveHighlights()).toHaveLength(1);

      vi.advanceTimersByTime(1000);

      expect(getActiveHighlights()).toHaveLength(0);

      vi.useRealTimers();
    });

    it('should not auto-remove when duration is 0', async () => {
      vi.useFakeTimers();

      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      createHighlight(target, { duration: 0 });

      expect(getActiveHighlights()).toHaveLength(1);

      vi.advanceTimersByTime(10000);

      expect(getActiveHighlights()).toHaveLength(1);

      vi.useRealTimers();
    });
  });

  describe('removeHighlight', () => {
    it('should remove highlight from DOM', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);
      expect(document.body.contains(overlay.element)).toBe(true);

      removeHighlight(overlay);
      expect(document.body.contains(overlay.element)).toBe(false);
    });

    it('should remove highlight from active list', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);
      expect(getActiveHighlights()).toHaveLength(1);

      removeHighlight(overlay);
      expect(getActiveHighlights()).toHaveLength(0);
    });
  });

  describe('removeAllHighlights', () => {
    it('should remove all highlights', () => {
      const target1 = document.createElement('div');
      const target2 = document.createElement('div');
      document.body.appendChild(target1);
      document.body.appendChild(target2);

      vi.spyOn(target1, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      vi.spyOn(target2, 'getBoundingClientRect').mockReturnValue({
        top: 200,
        left: 0,
        bottom: 300,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 200,
        toJSON: () => ({}),
      });

      const overlay1 = createHighlight(target1);
      const overlay2 = createHighlight(target2);

      expect(getActiveHighlights()).toHaveLength(2);

      removeAllHighlights();

      expect(getActiveHighlights()).toHaveLength(0);
      expect(document.body.contains(overlay1.element)).toBe(false);
      expect(document.body.contains(overlay2.element)).toBe(false);
    });
  });

  describe('updateHighlightPosition', () => {
    it('should update overlay position to match target', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      const mockRect = vi.spyOn(target, 'getBoundingClientRect');
      mockRect.mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);

      // Simulate element moving
      mockRect.mockReturnValue({
        top: 200,
        left: 300,
        bottom: 400,
        right: 500,
        width: 200,
        height: 200,
        x: 300,
        y: 200,
        toJSON: () => ({}),
      });

      updateHighlightPosition(overlay);

      expect(overlay.element.style.top).toBe('200px');
      expect(overlay.element.style.left).toBe('300px');
      expect(overlay.element.style.width).toBe('200px');
      expect(overlay.element.style.height).toBe('200px');
    });
  });

  describe('hasHighlight', () => {
    it('should return true if element has highlight', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      expect(hasHighlight(target)).toBe(false);

      createHighlight(target);

      expect(hasHighlight(target)).toBe(true);
    });
  });

  describe('getHighlightFor', () => {
    it('should return highlight for element', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 100,
        right: 100,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const overlay = createHighlight(target);
      const found = getHighlightFor(target);

      expect(found).toBe(overlay);
    });

    it('should return undefined if no highlight', () => {
      const target = document.createElement('div');
      document.body.appendChild(target);

      expect(getHighlightFor(target)).toBeUndefined();
    });
  });

  describe('injectHighlightStyles', () => {
    it('should inject style element', () => {
      expect(document.getElementById('ai-highlight-styles')).toBeNull();

      injectHighlightStyles();

      const styleElement = document.getElementById('ai-highlight-styles');
      expect(styleElement).not.toBeNull();
      expect(styleElement?.tagName).toBe('STYLE');
    });

    it('should only inject once', () => {
      injectHighlightStyles();
      injectHighlightStyles();
      injectHighlightStyles();

      const styles = document.querySelectorAll('#ai-highlight-styles');
      expect(styles).toHaveLength(1);
    });
  });

  describe('removeHighlightStyles', () => {
    it('should remove injected styles', () => {
      injectHighlightStyles();
      expect(document.getElementById('ai-highlight-styles')).not.toBeNull();

      removeHighlightStyles();
      expect(document.getElementById('ai-highlight-styles')).toBeNull();
    });
  });
});
