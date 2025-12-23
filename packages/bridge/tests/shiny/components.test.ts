import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  classifyInputType,
  classifyOutputType,
  detectChartLibrary,
  bindingToDescriptor,
  discoverAllComponents,
} from '../../src/shiny/components';
import type { ShinyBinding } from '../../src/shiny/bindings';
import type { ComponentDescriptor } from '../../src/protocol/types';

// =============================================================================
// Helpers
// =============================================================================

function createBinding(
  id: string,
  bindingType: string,
  direction: 'input' | 'output',
  classes: string[] = []
): ShinyBinding {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add(...classes);
  document.body.appendChild(el);
  return { id, bindingType, direction, element: el };
}

function createOutputElement(id: string, classes: string[] = []): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add(...classes);
  document.body.appendChild(el);
  return el;
}

// =============================================================================
// Tests
// =============================================================================

describe('Component Classification', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // classifyInputType
  // ===========================================================================

  describe('classifyInputType', () => {
    it('should classify selectInput as filter', () => {
      const binding = createBinding('my-select', 'shiny.selectInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify selectizeInput as filter', () => {
      const binding = createBinding('my-selectize', 'shiny.selectizeInput', 'input', ['selectized']);
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify sliderInput as filter', () => {
      const binding = createBinding('my-slider', 'shiny.sliderInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify dateInput as filter', () => {
      const binding = createBinding('my-date', 'shiny.dateInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify dateRangeInput as filter', () => {
      const binding = createBinding('my-daterange', 'shiny.dateRangeInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify actionButton as button', () => {
      const binding = createBinding('my-button', 'shiny.actionButton', 'input', ['action-button']);
      expect(classifyInputType(binding)).toBe('button');
    });

    it('should classify actionLink as button', () => {
      const binding = createBinding('my-link', 'shiny.actionLink', 'input');
      expect(classifyInputType(binding)).toBe('button');
    });

    it('should classify textInput as input', () => {
      const binding = createBinding('my-text', 'shiny.textInput', 'input');
      expect(classifyInputType(binding)).toBe('input');
    });

    it('should classify textAreaInput as input', () => {
      const binding = createBinding('my-textarea', 'shiny.textAreaInput', 'input');
      expect(classifyInputType(binding)).toBe('input');
    });

    it('should classify numericInput as input', () => {
      const binding = createBinding('my-numeric', 'shiny.numericInput', 'input');
      expect(classifyInputType(binding)).toBe('input');
    });

    it('should classify passwordInput as input', () => {
      const binding = createBinding('my-password', 'shiny.passwordInput', 'input');
      expect(classifyInputType(binding)).toBe('input');
    });

    it('should classify checkboxInput as filter', () => {
      const binding = createBinding('my-checkbox', 'shiny.checkboxInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify checkboxGroupInput as filter', () => {
      const binding = createBinding('my-checkboxes', 'shiny.checkboxGroupInput', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify radioButtons as filter', () => {
      const binding = createBinding('my-radio', 'shiny.radioButtons', 'input');
      expect(classifyInputType(binding)).toBe('filter');
    });

    it('should classify fileInput as input', () => {
      const binding = createBinding('my-file', 'shiny.fileInput', 'input');
      expect(classifyInputType(binding)).toBe('input');
    });

    it('should classify unknown binding types as unknown', () => {
      const binding = createBinding('custom-input', 'custom.weirdBinding', 'input');
      expect(classifyInputType(binding)).toBe('unknown');
    });
  });

  // ===========================================================================
  // classifyOutputType
  // ===========================================================================

  describe('classifyOutputType', () => {
    it('should classify plotOutput as chart', () => {
      const binding = createBinding('my-plot', 'shiny.plotOutput', 'output', ['shiny-plot-output']);
      expect(classifyOutputType(binding)).toBe('chart');
    });

    it('should classify plotly as chart', () => {
      const binding = createBinding('my-plotly', 'plotly', 'output', ['js-plotly-plot']);
      expect(classifyOutputType(binding)).toBe('chart');
    });

    it('should classify echarts4r as chart', () => {
      const binding = createBinding('my-echarts', 'echarts4r', 'output', ['echarts4r']);
      expect(classifyOutputType(binding)).toBe('chart');
    });

    it('should classify highcharter as chart', () => {
      const binding = createBinding('my-highchart', 'highcharter', 'output', ['highchart']);
      expect(classifyOutputType(binding)).toBe('chart');
    });

    it('should classify tableOutput as table', () => {
      const binding = createBinding('my-table', 'shiny.tableOutput', 'output');
      expect(classifyOutputType(binding)).toBe('table');
    });

    it('should classify dataTableOutput as table', () => {
      const binding = createBinding('my-dt', 'shiny.dataTableOutput', 'output', ['datatables']);
      expect(classifyOutputType(binding)).toBe('table');
    });

    it('should classify datatableOutput as table', () => {
      const binding = createBinding('my-dt2', 'shiny.datatableOutput', 'output');
      expect(classifyOutputType(binding)).toBe('table');
    });

    it('should classify textOutput as text', () => {
      const binding = createBinding('my-text', 'shiny.textOutput', 'output', ['shiny-text-output']);
      expect(classifyOutputType(binding)).toBe('text');
    });

    it('should classify verbatimTextOutput as text', () => {
      const binding = createBinding('my-verbatim', 'shiny.verbatimTextOutput', 'output');
      expect(classifyOutputType(binding)).toBe('text');
    });

    it('should classify htmlOutput as container', () => {
      const binding = createBinding('my-html', 'shiny.htmlOutput', 'output', ['shiny-html-output']);
      expect(classifyOutputType(binding)).toBe('container');
    });

    it('should classify uiOutput as container', () => {
      const binding = createBinding('my-ui', 'shiny.uiOutput', 'output');
      expect(classifyOutputType(binding)).toBe('container');
    });

    it('should classify imageOutput as chart', () => {
      const binding = createBinding('my-image', 'shiny.imageOutput', 'output', ['shiny-image-output']);
      expect(classifyOutputType(binding)).toBe('chart');
    });

    it('should classify downloadButton as button', () => {
      const binding = createBinding('my-download', 'shiny.downloadButton', 'output');
      expect(classifyOutputType(binding)).toBe('button');
    });

    it('should classify unknown output binding as unknown', () => {
      const binding = createBinding('custom-output', 'custom.weirdOutput', 'output');
      expect(classifyOutputType(binding)).toBe('unknown');
    });
  });

  // ===========================================================================
  // detectChartLibrary
  // ===========================================================================

  describe('detectChartLibrary', () => {
    it('should detect plotly', () => {
      const el = createOutputElement('chart', ['js-plotly-plot']);
      expect(detectChartLibrary(el)).toBe('plotly');
    });

    it('should detect echarts4r', () => {
      const el = createOutputElement('chart', ['echarts4r']);
      expect(detectChartLibrary(el)).toBe('echarts4r');
    });

    it('should detect highcharter', () => {
      const el = createOutputElement('chart', ['highchart']);
      expect(detectChartLibrary(el)).toBe('highcharter');
    });

    it('should detect leaflet', () => {
      const el = createOutputElement('map', ['leaflet']);
      expect(detectChartLibrary(el)).toBe('leaflet');
    });

    it('should detect dygraphs', () => {
      const el = createOutputElement('chart', ['dygraphs']);
      expect(detectChartLibrary(el)).toBe('dygraphs');
    });

    it('should return undefined for static ggplot2 plots', () => {
      const el = createOutputElement('plot', ['shiny-plot-output']);
      const img = document.createElement('img');
      el.appendChild(img);
      expect(detectChartLibrary(el)).toBeUndefined();
    });

    it('should return undefined for unknown chart types', () => {
      const el = createOutputElement('chart', ['shiny-plot-output']);
      expect(detectChartLibrary(el)).toBeUndefined();
    });

    it('should check nested elements for plotly', () => {
      const container = createOutputElement('container', ['shiny-html-output']);
      const plotly = document.createElement('div');
      plotly.classList.add('js-plotly-plot');
      container.appendChild(plotly);
      expect(detectChartLibrary(container)).toBe('plotly');
    });
  });

  // ===========================================================================
  // bindingToDescriptor
  // ===========================================================================

  describe('bindingToDescriptor', () => {
    it('should convert binding to ComponentDescriptor', () => {
      const binding = createBinding('revenue-chart', 'shiny.plotOutput', 'output', ['shiny-plot-output']);
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.id).toBe('revenue-chart');
      expect(descriptor.type).toBe('chart');
    });

    it('should generate CSS selector from element ID', () => {
      const binding = createBinding('my-component', 'shiny.selectInput', 'input');
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.selector).toBe('#my-component');
    });

    it('should include subtype from binding type', () => {
      const binding = createBinding('plot', 'plotly', 'output', ['js-plotly-plot']);
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.subtype).toBe('plotly');
    });

    it('should find label from associated label element', () => {
      // Create label element
      const label = document.createElement('label');
      label.htmlFor = 'my-input';
      label.textContent = 'Select a value';
      document.body.appendChild(label);

      const binding = createBinding('my-input', 'shiny.selectInput', 'input');
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.label).toBe('Select a value');
    });

    it('should find label from control-label class', () => {
      // Create wrapper with control-label
      const wrapper = document.createElement('div');
      wrapper.classList.add('form-group');
      const label = document.createElement('label');
      label.classList.add('control-label');
      label.textContent = 'Amount';
      wrapper.appendChild(label);

      const input = document.createElement('div');
      input.id = 'amount-input';
      input.classList.add('shiny-bound-input');
      wrapper.appendChild(input);
      document.body.appendChild(wrapper);

      const binding: ShinyBinding = {
        id: 'amount-input',
        bindingType: 'shiny.numericInput',
        direction: 'input',
        element: input,
      };

      const descriptor = bindingToDescriptor(binding);
      expect(descriptor.label).toBe('Amount');
    });

    it('should include metadata with binding type and direction', () => {
      const binding = createBinding('test', 'shiny.sliderInput', 'input');
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.metadata).toBeDefined();
      expect(descriptor.metadata?.shinyBindingType).toBe('shiny.sliderInput');
      expect(descriptor.metadata?.direction).toBe('input');
    });

    it('should include chart library in metadata if detected', () => {
      const binding = createBinding('chart', 'plotly', 'output', ['js-plotly-plot']);
      const descriptor = bindingToDescriptor(binding);

      expect(descriptor.metadata?.chartLibrary).toBe('plotly');
    });
  });

  // ===========================================================================
  // discoverAllComponents
  // ===========================================================================

  describe('discoverAllComponents', () => {
    beforeEach(() => {
      // Setup mock Shiny
      const inputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];
      const outputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];

      (window as unknown as { Shiny: unknown }).Shiny = {
        inputBindings: {
          bindings: inputBindings,
          getBindings: () => inputBindings,
        },
        outputBindings: {
          bindings: outputBindings,
          getBindings: () => outputBindings,
        },
        setInputValue: () => {},
        addCustomMessageHandler: () => {},
        shinyapp: { config: {} },
      };
    });

    afterEach(() => {
      delete (window as unknown as { Shiny?: unknown }).Shiny;
    });

    it('should return empty array when no bindings exist', () => {
      const components = discoverAllComponents();
      expect(components).toEqual([]);
    });

    it('should discover both inputs and outputs', () => {
      const shiny = (window as unknown as { Shiny: { inputBindings: { bindings: unknown[] }; outputBindings: { bindings: unknown[] } } }).Shiny;

      const input = document.createElement('div');
      input.id = 'filter1';
      input.classList.add('shiny-bound-input');
      document.body.appendChild(input);

      const output = document.createElement('div');
      output.id = 'chart1';
      output.classList.add('shiny-plot-output');
      document.body.appendChild(output);

      shiny.inputBindings.bindings.push({ binding: { name: 'shiny.selectInput' }, el: input });
      shiny.outputBindings.bindings.push({ binding: { name: 'shiny.plotOutput' }, el: output });

      const components = discoverAllComponents();
      expect(components).toHaveLength(2);

      const filterComp = components.find((c) => c.id === 'filter1');
      const chartComp = components.find((c) => c.id === 'chart1');

      expect(filterComp?.type).toBe('filter');
      expect(chartComp?.type).toBe('chart');
    });

    it('should return empty array when Shiny not available', () => {
      delete (window as unknown as { Shiny?: unknown }).Shiny;
      const components = discoverAllComponents();
      expect(components).toEqual([]);
    });
  });
});
