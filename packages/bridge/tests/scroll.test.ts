import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  scrollToElement,
  isInViewport,
  isPartiallyInViewport,
  getScrollParent,
  scrollIntoViewIfNeeded,
  getScrollPosition,
  scrollTo,
  scrollBy,
  getVisibleArea,
} from '../src/utils/scroll';

describe('Scroll Utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    // Reset window scroll
    vi.spyOn(window, 'scrollX', 'get').mockReturnValue(0);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1024);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(768);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('scrollToElement', () => {
    it('should call scrollIntoView on element', async () => {
      const div = document.createElement('div');
      div.id = 'scroll-target';
      document.body.appendChild(div);

      const scrollIntoViewMock = vi.fn();
      div.scrollIntoView = scrollIntoViewMock;

      await scrollToElement('#scroll-target', { behavior: 'instant' });

      expect(scrollIntoViewMock).toHaveBeenCalledWith({
        behavior: 'instant',
        block: 'center',
        inline: 'nearest',
      });
    });

    it('should throw error if element not found', async () => {
      await expect(scrollToElement('#non-existent')).rejects.toThrow(
        'Element not found'
      );
    });

    it('should use default options', async () => {
      const div = document.createElement('div');
      div.id = 'target';
      document.body.appendChild(div);

      const scrollIntoViewMock = vi.fn();
      div.scrollIntoView = scrollIntoViewMock;

      await scrollToElement('#target', { behavior: 'instant' });

      expect(scrollIntoViewMock).toHaveBeenCalledWith(
        expect.objectContaining({
          block: 'center',
          inline: 'nearest',
        })
      );
    });
  });

  describe('isInViewport', () => {
    it('should return true for element fully in viewport', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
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

      expect(isInViewport(div)).toBe(true);
    });

    it('should return false for element above viewport', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -100,
        left: 100,
        bottom: -10,
        right: 200,
        width: 100,
        height: 90,
        x: 100,
        y: -100,
        toJSON: () => ({}),
      });

      expect(isInViewport(div)).toBe(false);
    });

    it('should return false for element below viewport', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: 800,
        left: 100,
        bottom: 900,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: 800,
        toJSON: () => ({}),
      });

      expect(isInViewport(div)).toBe(false);
    });

    it('should return false for element partially in viewport', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -50,
        left: 100,
        bottom: 50,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: -50,
        toJSON: () => ({}),
      });

      // isInViewport requires full visibility
      expect(isInViewport(div)).toBe(false);
    });
  });

  describe('isPartiallyInViewport', () => {
    it('should return true for partially visible element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -50,
        left: 100,
        bottom: 50,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: -50,
        toJSON: () => ({}),
      });

      expect(isPartiallyInViewport(div)).toBe(true);
    });

    it('should return false for completely hidden element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -200,
        left: 100,
        bottom: -100,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: -200,
        toJSON: () => ({}),
      });

      expect(isPartiallyInViewport(div)).toBe(false);
    });
  });

  describe('getScrollParent', () => {
    it('should find scrollable parent with overflow:auto', () => {
      const parent = document.createElement('div');
      parent.style.overflowY = 'auto';
      Object.defineProperty(parent, 'scrollHeight', { value: 500 });
      Object.defineProperty(parent, 'clientHeight', { value: 200 });

      const child = document.createElement('div');
      parent.appendChild(child);
      document.body.appendChild(parent);

      expect(getScrollParent(child)).toBe(parent);
    });

    it('should find scrollable parent with overflow:scroll', () => {
      const parent = document.createElement('div');
      parent.style.overflowY = 'scroll';
      Object.defineProperty(parent, 'scrollHeight', { value: 500 });
      Object.defineProperty(parent, 'clientHeight', { value: 200 });

      const child = document.createElement('div');
      parent.appendChild(child);
      document.body.appendChild(parent);

      expect(getScrollParent(child)).toBe(parent);
    });

    it('should return document.documentElement if no scrollable parent', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      expect(getScrollParent(div)).toBe(document.documentElement);
    });
  });

  describe('scrollIntoViewIfNeeded', () => {
    it('should scroll if element is not in viewport', async () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: 1000,
        left: 100,
        bottom: 1100,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: 1000,
        toJSON: () => ({}),
      });

      const scrollIntoViewMock = vi.fn();
      div.scrollIntoView = scrollIntoViewMock;

      await scrollIntoViewIfNeeded(div, { behavior: 'instant' });

      expect(scrollIntoViewMock).toHaveBeenCalled();
    });

    it('should not scroll if element is already in viewport', async () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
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

      const scrollIntoViewMock = vi.fn();
      div.scrollIntoView = scrollIntoViewMock;

      await scrollIntoViewIfNeeded(div, { behavior: 'instant' });

      expect(scrollIntoViewMock).not.toHaveBeenCalled();
    });
  });

  describe('getScrollPosition', () => {
    it('should return window scroll position when no element provided', () => {
      vi.spyOn(window, 'scrollX', 'get').mockReturnValue(100);
      vi.spyOn(window, 'scrollY', 'get').mockReturnValue(200);

      const pos = getScrollPosition();
      expect(pos).toEqual({ x: 100, y: 200 });
    });

    it('should return element scroll position', () => {
      const div = document.createElement('div');
      Object.defineProperty(div, 'scrollLeft', { value: 50 });
      Object.defineProperty(div, 'scrollTop', { value: 75 });

      const pos = getScrollPosition(div);
      expect(pos).toEqual({ x: 50, y: 75 });
    });
  });

  describe('scrollTo', () => {
    it('should call window.scrollTo with correct parameters', async () => {
      const scrollToMock = vi.fn();
      vi.spyOn(window, 'scrollTo').mockImplementation(scrollToMock);

      await scrollTo(100, 200, { behavior: 'instant' });

      expect(scrollToMock).toHaveBeenCalledWith({
        left: 100,
        top: 200,
        behavior: 'instant',
      });
    });
  });

  describe('scrollBy', () => {
    it('should call window.scrollBy with correct parameters', async () => {
      const scrollByMock = vi.fn();
      vi.spyOn(window, 'scrollBy').mockImplementation(scrollByMock);

      await scrollBy(50, 100, { behavior: 'instant' });

      expect(scrollByMock).toHaveBeenCalledWith({
        left: 50,
        top: 100,
        behavior: 'instant',
      });
    });
  });

  describe('getVisibleArea', () => {
    it('should calculate visible area for fully visible element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: 100,
        left: 100,
        bottom: 200,
        right: 300,
        width: 200,
        height: 100,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      });

      const area = getVisibleArea(div);
      expect(area.width).toBe(200);
      expect(area.height).toBe(100);
      expect(area.visibleWidth).toBe(200);
      expect(area.visibleHeight).toBe(100);
      expect(area.visibleRatio).toBe(1);
    });

    it('should calculate visible area for partially visible element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -50,
        left: 100,
        bottom: 50,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: -50,
        toJSON: () => ({}),
      });

      const area = getVisibleArea(div);
      expect(area.width).toBe(100);
      expect(area.height).toBe(100);
      expect(area.visibleWidth).toBe(100);
      expect(area.visibleHeight).toBe(50);
      expect(area.visibleRatio).toBe(0.5);
    });

    it('should return zero ratio for completely hidden element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: -200,
        left: 100,
        bottom: -100,
        right: 200,
        width: 100,
        height: 100,
        x: 100,
        y: -200,
        toJSON: () => ({}),
      });

      const area = getVisibleArea(div);
      expect(area.visibleRatio).toBe(0);
    });
  });
});
