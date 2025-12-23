import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  waitForElement,
  isVisible,
  getElementRect,
  generateSelector,
  findLabelFor,
  querySelectorSafe,
  querySelectorAllSafe,
  getScrollableAncestor,
  matchesCriteria,
  getCleanTextContent,
} from '../src/utils/dom';

describe('DOM Utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('waitForElement', () => {
    it('should resolve immediately if element exists', async () => {
      const div = document.createElement('div');
      div.id = 'test-element';
      document.body.appendChild(div);

      const result = await waitForElement('#test-element');
      expect(result).toBe(div);
    });

    it('should wait for element to appear', async () => {
      const promise = waitForElement('#delayed-element', 1000);

      // Add element after a short delay
      setTimeout(() => {
        const div = document.createElement('div');
        div.id = 'delayed-element';
        document.body.appendChild(div);
      }, 50);

      const result = await promise;
      expect(result.id).toBe('delayed-element');
    });

    it('should reject after timeout if element not found', async () => {
      await expect(waitForElement('#non-existent', 100)).rejects.toThrow(
        'Element not found'
      );
    });
  });

  describe('isVisible', () => {
    it('should return true for visible element', () => {
      const div = document.createElement('div');
      div.style.width = '100px';
      div.style.height = '100px';
      document.body.appendChild(div);

      // Mock getBoundingClientRect
      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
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

      expect(isVisible(div)).toBe(true);
    });

    it('should return false for display:none element', () => {
      const div = document.createElement('div');
      div.style.display = 'none';
      document.body.appendChild(div);

      expect(isVisible(div)).toBe(false);
    });

    it('should return false for visibility:hidden element', () => {
      const div = document.createElement('div');
      div.style.visibility = 'hidden';
      document.body.appendChild(div);

      expect(isVisible(div)).toBe(false);
    });

    it('should return false for zero-dimension element', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 0,
        bottom: 0,
        right: 0,
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      expect(isVisible(div)).toBe(false);
    });
  });

  describe('getElementRect', () => {
    it('should return element bounding rect', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      const mockRect = {
        top: 10,
        left: 20,
        bottom: 110,
        right: 120,
        width: 100,
        height: 100,
        x: 20,
        y: 10,
        toJSON: () => ({}),
      };

      vi.spyOn(div, 'getBoundingClientRect').mockReturnValue(mockRect);

      const rect = getElementRect(div);
      expect(rect.top).toBe(10);
      expect(rect.left).toBe(20);
      expect(rect.width).toBe(100);
      expect(rect.height).toBe(100);
    });
  });

  describe('generateSelector', () => {
    it('should use ID if available', () => {
      const div = document.createElement('div');
      div.id = 'unique-id';
      document.body.appendChild(div);

      expect(generateSelector(div)).toBe('#unique-id');
    });

    it('should use data-testid if available', () => {
      const div = document.createElement('div');
      div.setAttribute('data-testid', 'test-component');
      document.body.appendChild(div);

      expect(generateSelector(div)).toBe('[data-testid="test-component"]');
    });

    it('should use data-id if available', () => {
      const div = document.createElement('div');
      div.setAttribute('data-id', 'component-id');
      document.body.appendChild(div);

      expect(generateSelector(div)).toBe('[data-id="component-id"]');
    });

    it('should build path selector for element without ID', () => {
      const container = document.createElement('div');
      container.className = 'container';
      const child = document.createElement('span');
      child.className = 'child-element';
      container.appendChild(child);
      document.body.appendChild(container);

      const selector = generateSelector(child);
      expect(selector).toContain('span');
      expect(selector).toContain('.child-element');
    });
  });

  describe('findLabelFor', () => {
    it('should find label by for attribute', () => {
      const input = document.createElement('input');
      input.id = 'test-input';
      const label = document.createElement('label');
      label.setAttribute('for', 'test-input');
      label.textContent = 'Test Label';
      document.body.appendChild(label);
      document.body.appendChild(input);

      expect(findLabelFor(input)).toBe('Test Label');
    });

    it('should find parent label', () => {
      const label = document.createElement('label');
      label.textContent = 'Parent Label';
      const input = document.createElement('input');
      label.appendChild(input);
      document.body.appendChild(label);

      expect(findLabelFor(input)).toBe('Parent Label');
    });

    it('should find aria-label', () => {
      const input = document.createElement('input');
      input.setAttribute('aria-label', 'Aria Label');
      document.body.appendChild(input);

      expect(findLabelFor(input)).toBe('Aria Label');
    });

    it('should find aria-labelledby', () => {
      const label = document.createElement('span');
      label.id = 'label-element';
      label.textContent = 'Referenced Label';
      const input = document.createElement('input');
      input.setAttribute('aria-labelledby', 'label-element');
      document.body.appendChild(label);
      document.body.appendChild(input);

      expect(findLabelFor(input)).toBe('Referenced Label');
    });

    it('should use placeholder as fallback', () => {
      const input = document.createElement('input');
      input.placeholder = 'Enter value';
      document.body.appendChild(input);

      expect(findLabelFor(input)).toBe('Enter value');
    });

    it('should return undefined if no label found', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      expect(findLabelFor(div)).toBeUndefined();
    });
  });

  describe('querySelectorSafe', () => {
    it('should return element for valid selector', () => {
      const div = document.createElement('div');
      div.id = 'test';
      document.body.appendChild(div);

      expect(querySelectorSafe('#test')).toBe(div);
    });

    it('should return null for invalid selector', () => {
      expect(querySelectorSafe('invalid[[')).toBeNull();
    });

    it('should return null for non-existent element', () => {
      expect(querySelectorSafe('#non-existent')).toBeNull();
    });
  });

  describe('querySelectorAllSafe', () => {
    it('should return elements for valid selector', () => {
      const div1 = document.createElement('div');
      div1.className = 'item';
      const div2 = document.createElement('div');
      div2.className = 'item';
      document.body.appendChild(div1);
      document.body.appendChild(div2);

      const results = querySelectorAllSafe('.item');
      expect(results).toHaveLength(2);
    });

    it('should return empty array for invalid selector', () => {
      expect(querySelectorAllSafe('invalid[[')).toEqual([]);
    });
  });

  describe('getScrollableAncestor', () => {
    it('should find scrollable parent', () => {
      const scrollContainer = document.createElement('div');

      Object.defineProperty(scrollContainer, 'scrollHeight', {
        value: 200,
        configurable: true,
      });
      Object.defineProperty(scrollContainer, 'clientHeight', {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(scrollContainer, 'scrollWidth', {
        value: 100,
        configurable: true,
      });
      Object.defineProperty(scrollContainer, 'clientWidth', {
        value: 100,
        configurable: true,
      });

      // Mock getComputedStyle to return overflow: auto
      const originalGetComputedStyle = window.getComputedStyle;
      vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => {
        if (el === scrollContainer) {
          return {
            ...originalGetComputedStyle(el),
            overflowY: 'auto',
            overflowX: 'auto',
          } as CSSStyleDeclaration;
        }
        return originalGetComputedStyle(el);
      });

      const child = document.createElement('div');
      scrollContainer.appendChild(child);
      document.body.appendChild(scrollContainer);

      expect(getScrollableAncestor(child)).toBe(scrollContainer);
    });

    it('should return null if no scrollable ancestor', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      expect(getScrollableAncestor(div)).toBeNull();
    });
  });

  describe('matchesCriteria', () => {
    it('should match by tagName', () => {
      const div = document.createElement('div');
      expect(matchesCriteria(div, { tagName: 'div' })).toBe(true);
      expect(matchesCriteria(div, { tagName: 'span' })).toBe(false);
    });

    it('should match by className', () => {
      const div = document.createElement('div');
      div.className = 'test-class';
      expect(matchesCriteria(div, { className: 'test-class' })).toBe(true);
      expect(matchesCriteria(div, { className: 'other' })).toBe(false);
    });

    it('should match by hasAttribute', () => {
      const input = document.createElement('input');
      input.setAttribute('disabled', '');
      expect(matchesCriteria(input, { hasAttribute: 'disabled' })).toBe(true);
      expect(matchesCriteria(input, { hasAttribute: 'readonly' })).toBe(false);
    });

    it('should match by textContains', () => {
      const div = document.createElement('div');
      div.textContent = 'Hello World';
      expect(matchesCriteria(div, { textContains: 'World' })).toBe(true);
      expect(matchesCriteria(div, { textContains: 'Foo' })).toBe(false);
    });

    it('should match multiple criteria', () => {
      const div = document.createElement('div');
      div.className = 'button';
      div.textContent = 'Submit';
      expect(
        matchesCriteria(div, { tagName: 'div', className: 'button', textContains: 'Submit' })
      ).toBe(true);
    });
  });

  describe('getCleanTextContent', () => {
    it('should extract clean text content', () => {
      const div = document.createElement('div');
      div.innerHTML = 'Hello  <span>World</span>';
      expect(getCleanTextContent(div)).toBe('Hello World');
    });

    it('should exclude script content', () => {
      const div = document.createElement('div');
      div.innerHTML = 'Text<script>alert("hi")</script>Content';
      expect(getCleanTextContent(div)).toBe('TextContent');
    });

    it('should exclude style content', () => {
      const div = document.createElement('div');
      div.innerHTML = 'Text<style>.class { color: red; }</style>Content';
      expect(getCleanTextContent(div)).toBe('TextContent');
    });
  });
});
