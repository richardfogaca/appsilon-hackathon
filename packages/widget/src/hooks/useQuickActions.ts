/**
 * useQuickActions Hook
 *
 * Manages quick actions for the QuickActionsBar, combining
 * manifest-defined actions with hardcoded common actions.
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useBridge } from '../providers/BridgeProvider';
import type {
  QuickAction,
  QuickActionCategory,
  DashboardAction,
  ActionResult,
} from '../lib/types';
import type {
  ActionDescriptor,
  DashboardContext,
  ComponentDescriptor,
} from '@shiny-ai/bridge';

export interface UseQuickActionsResult {
  /** Available quick actions */
  actions: QuickAction[];
  /** Whether actions are loading */
  isLoading: boolean;
  /** Whether an action is currently executing */
  isExecuting: boolean;
  /** ID of the action currently executing */
  executingActionId: string | null;
  /** Error message if any */
  error: string | null;
  /** Execute a quick action */
  executeAction: (action: QuickAction) => Promise<ActionResult>;
  /** Refresh available actions */
  refreshActions: () => Promise<void>;
}

interface CommonAction {
  id: string;
  name: string;
  icon: string;
  category: QuickActionCategory;
  action: DashboardAction;
  condition: (ctx: DashboardContext | null) => boolean;
  priority: number;
}

/**
 * Hardcoded common actions with their display conditions
 * NOTE: Parameter names MUST match the R Shiny handler expectations
 */
const COMMON_ACTIONS: CommonAction[] = [
  {
    id: 'quick-q4-2024',
    name: 'Q4 2024',
    icon: 'calendar',
    category: 'update',
    // Shiny expects { start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' }
    action: { type: 'set_date_range', params: { start: '2024-10-01', end: '2024-12-31' } },
    condition: () => true,
    priority: 95,
  },
  {
    id: 'quick-reset-filters',
    name: 'Reset Filters',
    icon: 'x-circle',
    category: 'update',
    // Clears all filters to default values
    action: { type: 'reset_filters', params: {} },
    condition: () => true,
    priority: 90,
  },
  {
    id: 'quick-export-csv',
    name: 'Export CSV',
    icon: 'download',
    category: 'configure',
    // Export filtered data to CSV
    action: { type: 'export_csv', params: {} },
    condition: () => true,
    priority: 75,
  },
  {
    id: 'quick-enterprise',
    name: 'Enterprise Only',
    icon: 'building',
    category: 'update',
    // Shiny expects 'filterId' (camelCase) and full input ID 'segment_filter'
    action: { type: 'set_filter', params: { filterId: 'segment_filter', value: 'Enterprise' } },
    condition: () => true,
    priority: 85,
  },
  {
    id: 'quick-regional-view',
    name: 'Compare Regions',
    icon: 'map',
    category: 'navigate',
    // Shiny expects 'target' not 'path', and value without leading slash
    action: { type: 'navigate_to', params: { target: 'regional' } },
    condition: (ctx) => ctx?.currentPage !== '/regional',
    priority: 80,
  },
  {
    id: 'quick-emea',
    name: 'EMEA Region',
    icon: 'map',
    category: 'update',
    // Filter to show EMEA region only
    action: { type: 'set_filter', params: { filterId: 'region_filter', value: 'EMEA' } },
    condition: () => true,
    priority: 70,
  },
];

/**
 * Check if context has a visible component of the given type(s)
 */
function hasVisibleComponentType(
  ctx: DashboardContext | null,
  types: string | string[]
): boolean {
  if (!ctx?.visibleComponents) return false;
  const typeArray = Array.isArray(types) ? types : [types];
  return ctx.visibleComponents.some((c: ComponentDescriptor) =>
    typeArray.includes(c.type)
  );
}

/**
 * Check if context has active filters
 */
function hasActiveFilters(ctx: DashboardContext | null): boolean {
  return (ctx?.activeFilters?.length ?? 0) > 0;
}

/**
 * Get icon name for action category
 */
function getCategoryIcon(category: QuickActionCategory): string {
  switch (category) {
    case 'create':
      return 'plus';
    case 'update':
      return 'edit';
    case 'delete':
      return 'trash';
    case 'navigate':
      return 'arrow-right';
    case 'configure':
      return 'settings';
    default:
      return 'zap';
  }
}

/**
 * Get default parameter values for an action
 */
function getDefaultParams(
  parameters?: ActionDescriptor['parameters']
): Record<string, unknown> {
  if (!parameters) return {};
  const params: Record<string, unknown> = {};
  for (const param of parameters) {
    if (param.default !== undefined) {
      params[param.name] = param.default;
    }
  }
  return params;
}

/**
 * Calculate priority for a manifest action based on context
 */
function calculateManifestActionPriority(
  action: ActionDescriptor,
  _context: DashboardContext | null
): number {
  let priority = 40; // Base priority for manifest actions

  // Boost navigate/update actions (common quick actions)
  if (action.category === 'navigate') priority += 15;
  if (action.category === 'update') priority += 10;

  // Boost actions that don't require parameters
  if (!action.parameters?.some((p) => p.required)) priority += 10;

  // Lower priority for destructive actions
  if (action.category === 'delete') priority -= 20;
  if (action.requiresConfirmation) priority -= 15;

  return priority;
}

/**
 * Build quick actions from manifest actions and hardcoded common actions
 */
function buildQuickActions(
  manifestActions: ActionDescriptor[],
  context: DashboardContext | null
): QuickAction[] {
  const actions: QuickAction[] = [];

  // 1. Add matching hardcoded actions
  for (const common of COMMON_ACTIONS) {
    if (common.condition(context)) {
      actions.push({
        id: common.id,
        name: common.name,
        icon: common.icon,
        category: common.category,
        dashboardAction: common.action,
        isEnabled: true,
        priority: common.priority,
      });
    }
  }

  // 2. Add manifest actions (skip if we already have a similar action)
  for (const manifest of manifestActions) {
    // Skip if already have a similar hardcoded action
    if (actions.some((a) => a.dashboardAction.type === manifest.id)) continue;

    // Skip confirmation-required actions (not suitable for quick actions)
    if (manifest.requiresConfirmation) continue;

    // Calculate priority based on category and context
    const priority = calculateManifestActionPriority(manifest, context);

    actions.push({
      id: `manifest-${manifest.id}`,
      name: manifest.name,
      icon: getCategoryIcon(manifest.category),
      category: manifest.category,
      dashboardAction: {
        type: manifest.id,
        params: getDefaultParams(manifest.parameters),
      },
      isEnabled: true,
      priority,
    });
  }

  // 3. Sort by priority and limit to 5 actions
  return actions.sort((a, b) => b.priority - a.priority).slice(0, 5);
}

/**
 * Hook for managing quick actions in the widget
 */
export function useQuickActions(): UseQuickActionsResult {
  const { bridge } = useBridge();

  const [manifestActions, setManifestActions] = useState<ActionDescriptor[]>(
    []
  );
  const [context, setContext] = useState<DashboardContext | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executingActionId, setExecutingActionId] = useState<string | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch available actions and context from bridge
   */
  const refreshActions = useCallback(async (): Promise<void> => {
    if (!bridge) {
      setManifestActions([]);
      setContext(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Always get context for hardcoded actions
      const ctx = await bridge.getCurrentContext();
      setContext(ctx);

      // Only get manifest actions if Level 2+ is supported
      if (bridge.supportsActions()) {
        const actions = await bridge.getAvailableActions();
        setManifestActions(actions);
      } else {
        setManifestActions([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load actions');
    } finally {
      setIsLoading(false);
    }
  }, [bridge]);

  /**
   * Build quick actions from manifest + hardcoded
   */
  const actions = useMemo(() => {
    return buildQuickActions(manifestActions, context);
  }, [manifestActions, context]);

  /**
   * Execute a quick action via bridge
   */
  const executeAction = useCallback(
    async (action: QuickAction): Promise<ActionResult> => {
      console.log('[useQuickActions] executeAction called:', action.dashboardAction);
      if (!bridge) {
        console.log('[useQuickActions] No bridge available');
        return { success: false, error: 'Bridge not available' };
      }

      setIsExecuting(true);
      setExecutingActionId(action.id);
      setError(null);

      try {
        console.log('[useQuickActions] Calling bridge.executeAction...');
        const result = await bridge.executeAction(action.dashboardAction);
        console.log('[useQuickActions] Result:', result);
        // Refresh context after action
        await refreshActions();
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Action execution failed';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      } finally {
        setIsExecuting(false);
        setExecutingActionId(null);
      }
    },
    [bridge, refreshActions]
  );

  // Initial load and subscribe to events
  useEffect(() => {
    refreshActions();

    if (!bridge) return;

    // Subscribe to navigation and input changes to refresh actions
    const unsubNav = bridge.onEvent('navigation', () => {
      refreshActions();
    });
    const unsubInput = bridge.onEvent('input-change', () => {
      refreshActions();
    });

    return () => {
      unsubNav();
      unsubInput();
    };
  }, [bridge, refreshActions]);

  return {
    actions,
    isLoading,
    isExecuting,
    executingActionId,
    error,
    executeAction,
    refreshActions,
  };
}
