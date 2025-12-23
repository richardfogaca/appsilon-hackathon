import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  isShinyAvailable,
  isShinyInitialized,
  discoverInputBindings,
  discoverOutputBindings,
  getInputValue,
  setInputValue,
  type ShinyBinding,
} from '../../src/shiny/bindings';

// =============================================================================
// Mock Setup
// =============================================================================

interface MockShiny {
  inputBindings: {
    bindings: Array<{ binding: { name: string }; el: HTMLElement }>;
    getBindings: () => Array<{ binding: { name: string }; el: HTMLElement }>;
  };
  outputBindings: {
    bindings: Array<{ binding: { name: string }; el: HTMLElement }>;
    getBindings: () => Array<{ binding: { name: string }; el: HTMLElement }>;
  };
  setInputValue: ReturnType<typeof vi.fn>;
  addCustomMessageHandler: ReturnType<typeof vi.fn>;
  shinyapp?: { config: Record<string, unknown> };
}

function createMockShiny(): MockShiny {
  const inputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];
  const outputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];

  return {
    inputBindings: {
      bindings: inputBindings,
      getBindings: () => inputBindings,
    },
    outputBindings: {
      bindings: outputBindings,
      getBindings: () => outputBindings,
    },
    setInputValue: vi.fn(),
    addCustomMessageHandler: vi.fn(),
    shinyapp: { config: {} },
  };
}

function createInputElement(id: string, classes: string[] = []): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add('shiny-bound-input', ...classes);
  document.body.appendChild(el);
  return el;
}

function createOutputElement(id: string, classes: string[] = []): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add('shiny-bound-output', ...classes);
  document.body.appendChild(el);
  return el;
}

// =============================================================================
// Tests
// =============================================================================

describe('Shiny Bindings', () => {
  let mockShiny: MockShiny;

  beforeEach(() => {
    mockShiny = createMockShiny();
    (window as unknown as { Shiny: MockShiny }).Shiny = mockShiny;
  });

  afterEach(() => {
    delete (window as unknown as { Shiny?: MockShiny }).Shiny;
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // isShinyAvailable
  // ===========================================================================

  describe('isShinyAvailable', () => {
    it('should return true when window.Shiny exists', () => {
      expect(isShinyAvailable()).toBe(true);
    });

    it('should return false when Shiny not loaded', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      expect(isShinyAvailable()).toBe(false);
    });

    it('should return false when Shiny is undefined', () => {
      (window as unknown as { Shiny?: unknown }).Shiny = undefined;
      expect(isShinyAvailable()).toBe(false);
    });
  });

  // ===========================================================================
  // isShinyInitialized
  // ===========================================================================

  describe('isShinyInitialized', () => {
    it('should return true when shinyapp exists', () => {
      expect(isShinyInitialized()).toBe(true);
    });

    it('should return false when shinyapp is not present', () => {
      delete mockShiny.shinyapp;
      expect(isShinyInitialized()).toBe(false);
    });

    it('should return false when Shiny is not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      expect(isShinyInitialized()).toBe(false);
    });
  });

  // ===========================================================================
  // discoverInputBindings
  // ===========================================================================

  describe('discoverInputBindings', () => {
    it('should return empty array when no inputs bound', () => {
      const bindings = discoverInputBindings();
      expect(bindings).toEqual([]);
    });

    it('should find all bound inputs', () => {
      const el1 = createInputElement('input1');
      const el2 = createInputElement('input2');

      mockShiny.inputBindings.bindings.push(
        { binding: { name: 'shiny.selectInput' }, el: el1 },
        { binding: { name: 'shiny.textInput' }, el: el2 }
      );

      const bindings = discoverInputBindings();
      expect(bindings).toHaveLength(2);
    });

    it('should extract input id from element', () => {
      const el = createInputElement('my-select');
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.selectInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].id).toBe('my-select');
    });

    it('should extract binding type from name', () => {
      const el = createInputElement('test');
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.selectInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].bindingType).toBe('shiny.selectInput');
    });

    it('should set direction to input', () => {
      const el = createInputElement('test');
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.textInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].direction).toBe('input');
    });

    it('should include element reference', () => {
      const el = createInputElement('test');
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.textInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].element).toBe(el);
    });

    it('should handle selectize inputs', () => {
      const el = createInputElement('selectize-input', ['selectized']);
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.selectInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].bindingType).toBe('shiny.selectInput');
      expect(bindings[0].id).toBe('selectize-input');
    });

    it('should handle slider inputs', () => {
      const el = createInputElement('slider-input', ['js-range-slider']);
      mockShiny.inputBindings.bindings.push({ binding: { name: 'shiny.sliderInput' }, el });

      const bindings = discoverInputBindings();
      expect(bindings[0].bindingType).toBe('shiny.sliderInput');
    });

    it('should return empty array when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      const bindings = discoverInputBindings();
      expect(bindings).toEqual([]);
    });
  });

  // ===========================================================================
  // discoverOutputBindings
  // ===========================================================================

  describe('discoverOutputBindings', () => {
    it('should return empty array when no outputs bound', () => {
      const bindings = discoverOutputBindings();
      expect(bindings).toEqual([]);
    });

    it('should find all bound outputs', () => {
      const el1 = createOutputElement('plot1', ['shiny-plot-output']);
      const el2 = createOutputElement('table1', ['shiny-datatable-output']);

      mockShiny.outputBindings.bindings.push(
        { binding: { name: 'shiny.plotOutput' }, el: el1 },
        { binding: { name: 'shiny.datatableOutput' }, el: el2 }
      );

      const bindings = discoverOutputBindings();
      expect(bindings).toHaveLength(2);
    });

    it('should extract output id from element', () => {
      const el = createOutputElement('my-plot', ['shiny-plot-output']);
      mockShiny.outputBindings.bindings.push({ binding: { name: 'shiny.plotOutput' }, el });

      const bindings = discoverOutputBindings();
      expect(bindings[0].id).toBe('my-plot');
    });

    it('should set direction to output', () => {
      const el = createOutputElement('test', ['shiny-text-output']);
      mockShiny.outputBindings.bindings.push({ binding: { name: 'shiny.textOutput' }, el });

      const bindings = discoverOutputBindings();
      expect(bindings[0].direction).toBe('output');
    });

    it('should detect plotly outputs', () => {
      const el = createOutputElement('plotly-chart', ['js-plotly-plot']);
      mockShiny.outputBindings.bindings.push({ binding: { name: 'plotly' }, el });

      const bindings = discoverOutputBindings();
      expect(bindings[0].bindingType).toBe('plotly');
    });

    it('should detect DT outputs', () => {
      const el = createOutputElement('data-table', ['datatables']);
      mockShiny.outputBindings.bindings.push({ binding: { name: 'shiny.datatableOutput' }, el });

      const bindings = discoverOutputBindings();
      expect(bindings[0].bindingType).toBe('shiny.datatableOutput');
    });

    it('should return empty array when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      const bindings = discoverOutputBindings();
      expect(bindings).toEqual([]);
    });
  });

  // ===========================================================================
  // getInputValue
  // ===========================================================================

  describe('getInputValue', () => {
    it('should return undefined when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      const value = getInputValue('test');
      expect(value).toBeUndefined();
    });

    it('should return undefined for non-existent input', () => {
      const value = getInputValue('nonexistent');
      expect(value).toBeUndefined();
    });

    it('should get current value from text input', () => {
      const input = document.createElement('input');
      input.type = 'text';
      input.id = 'text-input';
      input.value = 'hello world';
      input.classList.add('shiny-bound-input');
      document.body.appendChild(input);

      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.textInput' },
        el: input,
      });

      const value = getInputValue('text-input');
      expect(value).toBe('hello world');
    });

    it('should get current value from select input', () => {
      const select = document.createElement('select');
      select.id = 'select-input';
      select.classList.add('shiny-bound-input');

      const option1 = document.createElement('option');
      option1.value = 'opt1';
      option1.text = 'Option 1';

      const option2 = document.createElement('option');
      option2.value = 'opt2';
      option2.text = 'Option 2';
      option2.selected = true;

      select.appendChild(option1);
      select.appendChild(option2);
      document.body.appendChild(select);

      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: select,
      });

      const value = getInputValue('select-input');
      expect(value).toBe('opt2');
    });

    it('should get current value from checkbox input', () => {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = 'checkbox-input';
      checkbox.checked = true;
      checkbox.classList.add('shiny-bound-input');
      document.body.appendChild(checkbox);

      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.checkboxInput' },
        el: checkbox,
      });

      const value = getInputValue('checkbox-input');
      expect(value).toBe(true);
    });
  });

  // ===========================================================================
  // setInputValue
  // ===========================================================================

  describe('setInputValue', () => {
    it('should call Shiny.setInputValue with id and value', () => {
      setInputValue('my-input', 'new value');
      expect(mockShiny.setInputValue).toHaveBeenCalledWith('my-input', 'new value', undefined);
    });

    it('should pass priority option when provided', () => {
      setInputValue('my-input', 42, { priority: 'event' });
      expect(mockShiny.setInputValue).toHaveBeenCalledWith('my-input', 42, { priority: 'event' });
    });

    it('should not throw when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      expect(() => setInputValue('test', 'value')).not.toThrow();
    });

    it('should set array values', () => {
      setInputValue('multi-select', ['a', 'b', 'c']);
      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        'multi-select',
        ['a', 'b', 'c'],
        undefined
      );
    });

    it('should set object values', () => {
      setInputValue('complex-input', { min: 10, max: 100 });
      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        'complex-input',
        { min: 10, max: 100 },
        undefined
      );
    });
  });
});
