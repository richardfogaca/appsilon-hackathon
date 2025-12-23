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
 * Discovers all Shiny input bindings.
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
  const entries = shiny.inputBindings.getBindings();

  for (const entry of entries) {
    // Skip entries without a valid element
    if (!entry.el) {
      continue;
    }
    const id = entry.el.id;
    if (!id) {
      continue;
    }

    bindings.push({
      id,
      bindingType: entry.binding.name,
      direction: 'input',
      element: entry.el,
    });
  }

  return bindings;
}

/**
 * Discovers all Shiny output bindings.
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
  const entries = shiny.outputBindings.getBindings();

  for (const entry of entries) {
    // Skip entries without a valid element
    if (!entry.el) {
      continue;
    }
    const id = entry.el.id;
    if (!id) {
      continue;
    }

    bindings.push({
      id,
      bindingType: entry.binding.name,
      direction: 'output',
      element: entry.el,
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

  const entries = shiny.inputBindings.getBindings();
  const entry = entries.find((e) => e.el.id === id);

  if (!entry) {
    return undefined;
  }

  const el = entry.el;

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
  return el.dataset.value;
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
