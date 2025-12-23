/**
 * Shiny Bindings Discovery
 *
 * Utilities for detecting and interacting with Shiny input/output bindings.
 * Works with the global Shiny JavaScript object provided by the R Shiny framework.
 */

// =============================================================================
// Types
// =============================================================================

/**
 * Represents a discovered Shiny binding (input or output).
 */
export interface ShinyBinding {
  /** Unique identifier (element ID) */
  id: string;
  /** The Shiny binding type (e.g., 'shiny.selectInput', 'plotly') */
  bindingType: string;
  /** Direction of data flow */
  direction: 'input' | 'output';
  /** Reference to the DOM element */
  element: HTMLElement;
}

/**
 * Options for setting an input value.
 */
export interface SetInputOptions {
  /** Priority level for the input update */
  priority?: 'event' | 'deferred';
}

/**
 * Internal Shiny binding structure from the Shiny JavaScript API.
 */
interface ShinyBindingEntry {
  binding: { name: string };
  el: HTMLElement;
}

/**
 * Shiny binding registry structure.
 */
interface ShinyBindingRegistry {
  bindings: ShinyBindingEntry[];
  getBindings(): ShinyBindingEntry[];
}

/**
 * Global Shiny object interface.
 */
interface ShinyGlobal {
  inputBindings: ShinyBindingRegistry;
  outputBindings: ShinyBindingRegistry;
  setInputValue(id: string, value: unknown, opts?: SetInputOptions): void;
  addCustomMessageHandler(type: string, handler: (message: unknown) => void): void;
  shinyapp?: { config: Record<string, unknown> };
}

// =============================================================================
// Shiny Detection
// =============================================================================

/**
 * Gets the global Shiny object if available.
 */
function getShiny(): ShinyGlobal | undefined {
  return (window as unknown as { Shiny?: ShinyGlobal }).Shiny;
}

/**
 * Checks if the Shiny JavaScript library is loaded.
 *
 * @returns true if window.Shiny exists and is defined
 */
export function isShinyAvailable(): boolean {
  const shiny = getShiny();
  return shiny !== undefined && shiny !== null;
}

/**
 * Checks if Shiny is fully initialized and ready.
 *
 * @returns true if Shiny is available and the shinyapp is initialized
 */
export function isShinyInitialized(): boolean {
  const shiny = getShiny();
  if (!shiny) {
    return false;
  }
  return shiny.shinyapp !== undefined;
}

// =============================================================================
// Binding Discovery
// =============================================================================

/**
 * Gets the binding type for an element from its data attribute or class.
 */
function getBindingType(element: HTMLElement, direction: 'input' | 'output'): string {
  // Try data-input-type or data-output-type attribute
  const dataType = element.dataset[direction === 'input' ? 'inputType' : 'outputType'];
  if (dataType) {
    return dataType;
  }

  // Try to infer from class names
  const classList = Array.from(element.classList);

  // Check for specific Shiny classes
  for (const cls of classList) {
    if (cls.startsWith('shiny-') && cls !== 'shiny-bound-input' && cls !== 'shiny-bound-output') {
      return cls;
    }
  }

  // Check for library-specific classes
  if (classList.includes('js-plotly-plot') || classList.includes('plotly')) {
    return 'plotly';
  }
  if (classList.includes('datatables')) {
    return 'datatables';
  }
  if (classList.includes('html-widget')) {
    // Check for specific widget types
    if (element.querySelector('.js-plotly-plot')) return 'plotly';
    if (element.querySelector('.leaflet')) return 'leaflet';
    if (element.querySelector('.echarts4r')) return 'echarts4r';
  }

  // Default based on direction
  return direction === 'input' ? 'shiny.input' : 'shiny.output';
}

/**
 * Discovers all Shiny input bindings.
 *
 * Uses DOM elements with the `.shiny-bound-input` class which are
 * elements that Shiny has bound to input handlers.
 *
 * @returns Array of discovered input bindings
 *
 * @example
 * ```typescript
 * const inputs = discoverInputBindings();
 * for (const input of inputs) {
 *   console.log(`Found input: ${input.id} (${input.bindingType})`);
 * }
 * ```
 */
export function discoverInputBindings(): ShinyBinding[] {
  const shiny = getShiny();
  if (!shiny) {
    return [];
  }

  const bindings: ShinyBinding[] = [];
  const elements = document.querySelectorAll<HTMLElement>('.shiny-bound-input');

  for (const element of elements) {
    const id = element.id;
    if (!id) {
      continue;
    }

    bindings.push({
      id,
      bindingType: getBindingType(element, 'input'),
      direction: 'input',
      element,
    });
  }

  return bindings;
}

/**
 * Discovers all Shiny output bindings.
 *
 * Uses DOM elements with the `.shiny-bound-output` class which are
 * elements that Shiny has bound to output handlers.
 *
 * @returns Array of discovered output bindings
 *
 * @example
 * ```typescript
 * const outputs = discoverOutputBindings();
 * for (const output of outputs) {
 *   console.log(`Found output: ${output.id} (${output.bindingType})`);
 * }
 * ```
 */
export function discoverOutputBindings(): ShinyBinding[] {
  const shiny = getShiny();
  if (!shiny) {
    return [];
  }

  const bindings: ShinyBinding[] = [];
  const elements = document.querySelectorAll<HTMLElement>('.shiny-bound-output');

  for (const element of elements) {
    const id = element.id;
    if (!id) {
      continue;
    }

    bindings.push({
      id,
      bindingType: getBindingType(element, 'output'),
      direction: 'output',
      element,
    });
  }

  return bindings;
}

// =============================================================================
// Value Operations
// =============================================================================

/**
 * Gets the current value of a Shiny input.
 *
 * @param id - The input ID
 * @returns The current value, or undefined if not found
 *
 * @example
 * ```typescript
 * const selected = getInputValue('my_select');
 * console.log(`Selected: ${selected}`);
 * ```
 */
export function getInputValue(id: string): unknown {
  const shiny = getShiny();
  if (!shiny) {
    return undefined;
  }

  // Find the input element directly by ID
  const el = document.getElementById(id);
  if (!el || !el.classList.contains('shiny-bound-input')) {
    return undefined;
  }

  // Handle different input types
  if (el instanceof HTMLInputElement) {
    if (el.type === 'checkbox') {
      return el.checked;
    }
    if (el.type === 'number') {
      return el.valueAsNumber;
    }
    return el.value;
  }

  if (el instanceof HTMLSelectElement) {
    return el.value;
  }

  if (el instanceof HTMLTextAreaElement) {
    return el.value;
  }

  // For other elements, try to get data attribute or return undefined
  return (el as HTMLElement).dataset.value;
}

/**
 * Sets a Shiny input value programmatically.
 *
 * @param id - The input ID
 * @param value - The value to set
 * @param options - Optional settings (priority)
 *
 * @example
 * ```typescript
 * // Set a select input
 * setInputValue('my_select', 'option2');
 *
 * // Set with event priority (triggers immediate update)
 * setInputValue('my_slider', 50, { priority: 'event' });
 * ```
 */
export function setInputValue(id: string, value: unknown, options?: SetInputOptions): void {
  const shiny = getShiny();
  if (!shiny) {
    return;
  }

  shiny.setInputValue(id, value, options);
}
