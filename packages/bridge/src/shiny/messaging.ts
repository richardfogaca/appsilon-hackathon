/**
 * Shiny Messaging
 *
 * Two-way communication between JavaScript and R Shiny backend
 * using Shiny.setInputValue and custom message handlers.
 */

import type { DashboardAction, ActionResult } from '../protocol/types';

// =============================================================================
// Constants
// =============================================================================

/** Input ID used for AI assistant actions */
export const AI_ACTION_INPUT = '__ai_assistant_action__';

/** Message type for AI assistant results from R */
export const AI_RESULT_MESSAGE = '__ai_assistant_result__';

/** Default timeout for action execution (5 seconds) */
const DEFAULT_TIMEOUT = 5000;

// =============================================================================
// Types
// =============================================================================

/**
 * Message sent to R backend.
 */
interface ActionMessage {
  type: string;
  params: unknown;
  timestamp: number;
  requestId?: string;
}

/**
 * Result message from R backend.
 */
interface ResultMessage {
  requestId?: string;
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;
}

/**
 * Options for executing actions.
 */
export interface ExecuteActionOptions {
  /** Timeout in milliseconds */
  timeout?: number;
}

/**
 * Action channel for continuous communication.
 */
export interface ActionChannel {
  send(action: DashboardAction): void;
  receive(): Promise<ActionResult>;
  close(): void;
}

/**
 * Global Shiny interface.
 */
interface ShinyGlobal {
  setInputValue(id: string, value: unknown, opts?: { priority?: string }): void;
  addCustomMessageHandler(type: string, handler: (message: unknown) => void): void;
}

// =============================================================================
// Helpers
// =============================================================================

/**
 * Gets the global Shiny object.
 */
function getShiny(): ShinyGlobal | undefined {
  return (window as unknown as { Shiny?: ShinyGlobal }).Shiny;
}

/**
 * Generates a unique request ID.
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// =============================================================================
// Core Messaging Functions
// =============================================================================

/**
 * Sends a message to the R backend via Shiny.setInputValue.
 *
 * @param type - The message type
 * @param data - The message data
 */
export function sendToR(type: string, params: unknown): void {
  const shiny = getShiny();
  if (!shiny) {
    return;
  }

  const message: ActionMessage = {
    type,
    params,
    timestamp: Date.now(),
  };

  shiny.setInputValue(AI_ACTION_INPUT, message, { priority: 'event' });
}

/**
 * Registers a custom message handler for receiving messages from R.
 *
 * @param type - The message type to handle
 * @param handler - The handler function
 */
export function registerMessageHandler(
  type: string,
  handler: (message: unknown) => void
): void {
  const shiny = getShiny();
  if (!shiny) {
    return;
  }

  shiny.addCustomMessageHandler(type, handler);
}

// =============================================================================
// Action Execution
// =============================================================================

/** Store for pending action callbacks */
const pendingActions = new Map<string, {
  resolve: (result: ActionResult) => void;
  timeoutId?: ReturnType<typeof setTimeout>;
}>();

/** Flag to track if result handler is registered */
let resultHandlerRegistered = false;

/**
 * Registers the result message handler (once).
 */
function ensureResultHandler(): void {
  if (resultHandlerRegistered) {
    return;
  }

  const shiny = getShiny();
  if (!shiny) {
    return;
  }

  shiny.addCustomMessageHandler(AI_RESULT_MESSAGE, (message: unknown) => {
    const result = message as ResultMessage;

    // If no requestId, notify all pending
    if (!result.requestId) {
      for (const [, pending] of pendingActions) {
        if (pending.timeoutId) {
          clearTimeout(pending.timeoutId);
        }
        pending.resolve({
          success: result.success,
          ...(result.message !== undefined && { message: result.message }),
          ...(result.error !== undefined && { error: result.error }),
          data: result.data,
        });
      }
      pendingActions.clear();
      return;
    }

    // Find the pending action
    const pending = pendingActions.get(result.requestId);
    if (pending) {
      if (pending.timeoutId) {
        clearTimeout(pending.timeoutId);
      }
      pendingActions.delete(result.requestId);
      pending.resolve({
        success: result.success,
        ...(result.message !== undefined && { message: result.message }),
        ...(result.error !== undefined && { error: result.error }),
        data: result.data,
      });
    }
  });

  resultHandlerRegistered = true;
}

/**
 * Executes an action via the R backend and waits for the result.
 *
 * @param action - The action to execute
 * @param options - Execution options
 * @returns Promise resolving to the action result
 */
export async function executeActionViaR(
  action: DashboardAction,
  options: ExecuteActionOptions = {}
): Promise<ActionResult> {
  const shiny = getShiny();
  if (!shiny) {
    return {
      success: false,
      error: 'Shiny is not available',
    };
  }

  const timeout = options.timeout ?? DEFAULT_TIMEOUT;
  const requestId = generateRequestId();

  // Ensure result handler is registered
  ensureResultHandler();

  return new Promise<ActionResult>((resolve) => {
    // Set up timeout
    const timeoutId = setTimeout(() => {
      pendingActions.delete(requestId);
      resolve({
        success: false,
        error: `Action timed out after ${timeout}ms`,
      });
    }, timeout);

    // Store the pending action
    pendingActions.set(requestId, { resolve, timeoutId });

    // Send the action
    const message: ActionMessage = {
      type: action.type,
      params: {
        ...action.params,
        targetComponent: action.targetComponent,
      },
      timestamp: Date.now(),
      requestId,
    };

    shiny.setInputValue(AI_ACTION_INPUT, message, { priority: 'event' });
  });
}

// =============================================================================
// Action Channel
// =============================================================================

/**
 * Creates a bidirectional action channel for continuous communication.
 *
 * @returns An action channel object
 */
export function createActionChannel(): ActionChannel {
  let closed = false;
  let pendingReceive: {
    resolve: (result: ActionResult) => void;
    reject: (error: Error) => void;
  } | null = null;

  // Register result handler
  const shiny = getShiny();
  if (shiny) {
    shiny.addCustomMessageHandler(AI_RESULT_MESSAGE, (message: unknown) => {
      if (closed) return;

      const result = message as ResultMessage;
      if (pendingReceive) {
        pendingReceive.resolve({
          success: result.success,
          ...(result.message !== undefined && { message: result.message }),
          ...(result.error !== undefined && { error: result.error }),
          data: result.data,
        });
        pendingReceive = null;
      }
    });
  }

  return {
    send(action: DashboardAction): void {
      if (closed) return;
      sendToR(action.type, action.params);
    },

    receive(): Promise<ActionResult> {
      if (closed) {
        return Promise.resolve({
          success: false,
          error: 'Channel is closed',
        });
      }

      return new Promise((resolve, reject) => {
        pendingReceive = { resolve, reject };
      });
    },

    close(): void {
      closed = true;
      if (pendingReceive) {
        pendingReceive.resolve({
          success: false,
          error: 'Channel closed',
        });
        pendingReceive = null;
      }
    },
  };
}
