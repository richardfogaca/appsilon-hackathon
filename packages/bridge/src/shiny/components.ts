/**
 * Shiny Component Classification
 *
 * Utilities for classifying Shiny bindings into component types
 * and converting them to ComponentDescriptor format.
 */

import type { ComponentType, ComponentDescriptor } from '../protocol/types';
import {
  discoverInputBindings,
  discoverOutputBindings,
  type ShinyBinding,
} from './bindings';
import { findLabelFor } from '../utils/dom';

// =============================================================================
// Input Classification
// =============================================================================

/** Input types that act as filters (selection, range) */
const FILTER_INPUT_TYPES = new Set([
  'shiny.selectInput',
  'shiny.selectizeInput',
  'shiny.sliderInput',
  'shiny.dateInput',
  'shiny.dateRangeInput',
  'shiny.checkboxInput',
  'shiny.checkboxGroupInput',
  'shiny.radioButtons',
]);

/** Input types that act as buttons (actions) */
const BUTTON_INPUT_TYPES = new Set([
  'shiny.actionButton',
  'shiny.actionLink',
]);

/** Input types that accept free-form text/numbers */
const TEXT_INPUT_TYPES = new Set([
  'shiny.textInput',
  'shiny.textAreaInput',
  'shiny.numericInput',
  'shiny.passwordInput',
  'shiny.fileInput',
]);

/**
 * Classifies a Shiny input binding into a ComponentType.
 *
 * @param binding - The input binding to classify
 * @returns The component type
 */
export function classifyInputType(binding: ShinyBinding): ComponentType {
  const { bindingType } = binding;

  if (FILTER_INPUT_TYPES.has(bindingType)) {
    return 'filter';
  }

  if (BUTTON_INPUT_TYPES.has(bindingType)) {
    return 'button';
  }

  if (TEXT_INPUT_TYPES.has(bindingType)) {
    return 'input';
  }

  return 'unknown';
}

// =============================================================================
// Output Classification
// =============================================================================

/** Output types that render charts/plots */
const CHART_OUTPUT_TYPES = new Set([
  'shiny.plotOutput',
  'shiny.imageOutput',
  'plotly',
  'echarts4r',
  'highcharter',
  'dygraphs',
  'leaflet',
]);

/** Output types that render tables */
const TABLE_OUTPUT_TYPES = new Set([
  'shiny.tableOutput',
  'shiny.dataTableOutput',
  'shiny.datatableOutput',
]);

/** Output types that render text */
const TEXT_OUTPUT_TYPES = new Set([
  'shiny.textOutput',
  'shiny.verbatimTextOutput',
]);

/** Output types that are containers for dynamic UI */
const CONTAINER_OUTPUT_TYPES = new Set([
  'shiny.htmlOutput',
  'shiny.uiOutput',
]);

/** Output types that are buttons */
const BUTTON_OUTPUT_TYPES = new Set([
  'shiny.downloadButton',
  'shiny.downloadLink',
]);

/**
 * Classifies a Shiny output binding into a ComponentType.
 *
 * @param binding - The output binding to classify
 * @returns The component type
 */
export function classifyOutputType(binding: ShinyBinding): ComponentType {
  const { bindingType } = binding;

  if (CHART_OUTPUT_TYPES.has(bindingType)) {
    return 'chart';
  }

  if (TABLE_OUTPUT_TYPES.has(bindingType)) {
    return 'table';
  }

  if (TEXT_OUTPUT_TYPES.has(bindingType)) {
    return 'text';
  }

  if (CONTAINER_OUTPUT_TYPES.has(bindingType)) {
    return 'container';
  }

  if (BUTTON_OUTPUT_TYPES.has(bindingType)) {
    return 'button';
  }

  return 'unknown';
}

// =============================================================================
// Chart Library Detection
// =============================================================================

/** CSS classes that indicate chart libraries */
const CHART_LIBRARY_CLASSES: Record<string, string> = {
  'js-plotly-plot': 'plotly',
  'plotly': 'plotly',
  'echarts4r': 'echarts4r',
  'highchart': 'highcharter',
  'leaflet': 'leaflet',
  'dygraphs': 'dygraphs',
};

/**
 * Detects the chart library used by an element.
 *
 * @param element - The element to check
 * @returns The chart library name, or undefined if not detected
 */
export function detectChartLibrary(element: HTMLElement): string | undefined {
  // Check element's own classes
  for (const [className, library] of Object.entries(CHART_LIBRARY_CLASSES)) {
    if (element.classList.contains(className)) {
      return library;
    }
  }

  // Check nested elements (for containers)
  for (const [className, library] of Object.entries(CHART_LIBRARY_CLASSES)) {
    if (element.querySelector(`.${className}`)) {
      return library;
    }
  }

  return undefined;
}

// =============================================================================
// Binding to Descriptor Conversion
// =============================================================================

/**
 * Extracts a subtype from the binding type name.
 */
function extractSubtype(bindingType: string, element: HTMLElement): string | undefined {
  // For chart outputs, try to detect the library
  const chartLibrary = detectChartLibrary(element);
  if (chartLibrary) {
    return chartLibrary;
  }

  // Extract from binding name (e.g., 'shiny.selectInput' -> 'selectInput')
  const parts = bindingType.split('.');
  if (parts.length > 1) {
    return parts[parts.length - 1];
  }

  // Return the binding type itself if it's a known library
  if (CHART_LIBRARY_CLASSES[bindingType]) {
    return bindingType;
  }

  return undefined;
}

/**
 * Finds a label for the binding element.
 */
function findBindingLabel(element: HTMLElement): string | undefined {
  // Try standard label lookup
  const label = findLabelFor(element);
  if (label) {
    return label;
  }

  // Try control-label class within form group
  const formGroup = element.closest('.form-group, .shiny-input-container');
  if (formGroup) {
    const controlLabel = formGroup.querySelector('.control-label, label');
    if (controlLabel && controlLabel.textContent) {
      return controlLabel.textContent.trim();
    }
  }

  return undefined;
}

/**
 * Converts a Shiny binding to a ComponentDescriptor.
 *
 * @param binding - The binding to convert
 * @returns A ComponentDescriptor representing the binding
 */
export function bindingToDescriptor(binding: ShinyBinding): ComponentDescriptor {
  const { id, bindingType, direction, element } = binding;

  // Classify the type
  const type = direction === 'input'
    ? classifyInputType(binding)
    : classifyOutputType(binding);

  // Generate selector
  const selector = `#${id}`;

  // Extract subtype
  const subtype = extractSubtype(bindingType, element);

  // Find label
  const label = findBindingLabel(element);

  // Detect chart library for metadata
  const chartLibrary = detectChartLibrary(element);

  // Build descriptor
  const descriptor: ComponentDescriptor = {
    id,
    type,
    selector,
    metadata: {
      shinyBindingType: bindingType,
      direction,
    },
  };

  if (subtype !== undefined) {
    descriptor.subtype = subtype;
  }

  if (label !== undefined) {
    descriptor.label = label;
  }

  if (chartLibrary !== undefined && descriptor.metadata) {
    descriptor.metadata.chartLibrary = chartLibrary;
  }

  return descriptor;
}

// =============================================================================
// Full Discovery
// =============================================================================

/**
 * Discovers all Shiny components (inputs and outputs) and converts them to ComponentDescriptors.
 *
 * @returns Array of all discovered components
 */
export function discoverAllComponents(): ComponentDescriptor[] {
  const inputBindings = discoverInputBindings();
  const outputBindings = discoverOutputBindings();

  const components: ComponentDescriptor[] = [];

  for (const binding of inputBindings) {
    components.push(bindingToDescriptor(binding));
  }

  for (const binding of outputBindings) {
    components.push(bindingToDescriptor(binding));
  }

  return components;
}
